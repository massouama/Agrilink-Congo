import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncOrderWithDelivery } from "@/lib/order-fulfilment";
import { DeliveryStatus, EntityType, PayoutStatus } from "@prisma/client";

// Fraction of the delivery fee paid to the transporter (80%)
const TRANSPORTER_FEE_RATE = 0.8;

// Valid transitions for a transporter
const TRANSPORTER_TRANSITIONS: Record<string, DeliveryStatus[]> = {
  ASSIGNED: ["ACCEPTED", "FAILED"],
  ACCEPTED: ["PICKUP_IN_PROGRESS", "FAILED"],
  PICKUP_IN_PROGRESS: ["COLLECTED", "FAILED"],
  COLLECTED: ["ON_ROUTE", "FAILED"],
  ON_ROUTE: ["DELIVERED", "FAILED"],
};

// Admin can do any transition
const ALL_STATUSES = Object.values(DeliveryStatus);

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const delivery = await prisma.delivery.findUnique({
    where: { id },
    include: {
      order: {
        include: {
          buyer: { select: { id: true, name: true, email: true, phone: true } },
          producer: { select: { id: true, name: true, email: true, phone: true } },
          items: {
            include: { product: { select: { name: true, unit: true } } },
          },
        },
      },
      transporter: { select: { id: true, name: true, email: true, phone: true } },
    },
  });

  if (!delivery) {
    return NextResponse.json({ error: "Livraison introuvable" }, { status: 404 });
  }

  // Access control
  const { role, id: userId } = session.user;
  if (
    role !== "ADMIN" &&
    !(role === "TRANSPORTER" && delivery.transporterId === userId) &&
    !(role === "BUYER" && delivery.order.buyerId === userId) &&
    !(role === "PRODUCER" && delivery.order.producerId === userId)
  ) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  return NextResponse.json({ delivery });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const delivery = await prisma.delivery.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      transporterId: true,
      transporterFee: true,
      orderId: true,
      order: { select: { deliveryFee: true, currency: true } },
    },
  });

  if (!delivery) {
    return NextResponse.json({ error: "Livraison introuvable" }, { status: 404 });
  }

  const { role, id: userId } = session.user;

  // Only transporter (assigned to this delivery) or admin
  if (role !== "ADMIN" && !(role === "TRANSPORTER" && delivery.transporterId === userId)) {
    return NextResponse.json({ error: "Non autorisé à modifier ce statut" }, { status: 403 });
  }

  const body = await req.json();

  // Admin-only: assign transporter
  if (role === "ADMIN" && body.transporterId !== undefined) {
    const transporterId: string | null = body.transporterId;

    const assignedDelivery = await prisma.$transaction(async (tx) => {
      const updated = await tx.delivery.update({
        where: { id },
        data: {
          transporterId: transporterId || null,
          // If currently UNASSIGNED and we're adding a transporter, move to ASSIGNED
          ...(transporterId && delivery.status === "UNASSIGNED" && { status: "ASSIGNED" }),
          // If removing transporter, revert to UNASSIGNED
          ...(!transporterId && { status: "UNASSIGNED" }),
        },
      });

      await tx.statusHistory.create({
        data: {
          entityType: EntityType.DELIVERY,
          entityId: id,
          oldStatus: delivery.status,
          newStatus: updated.status,
          changedByUserId: userId,
          note: transporterId
            ? `Transporteur assigné par l'administrateur`
            : `Transporteur retiré par l'administrateur`,
        },
      });
      await syncOrderWithDelivery(tx, delivery.orderId, updated.status, userId);

      return updated;
    });

    return NextResponse.json({ delivery: assignedDelivery });
  }

  const newStatus = body.status as DeliveryStatus;
  const note = body.note as string | undefined;

  if (!newStatus || !ALL_STATUSES.includes(newStatus)) {
    return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
  }

  // Check allowed transitions
  if (role === "TRANSPORTER") {
    const allowed = TRANSPORTER_TRANSITIONS[delivery.status] ?? [];
    if (!allowed.includes(newStatus)) {
      return NextResponse.json(
        { error: `Transition ${delivery.status} → ${newStatus} non autorisée.` },
        { status: 400 }
      );
    }
  }

  const now = new Date();
  const updatedDelivery = await prisma.$transaction(async (tx) => {
    const updated = await tx.delivery.update({
      where: { id },
      data: {
        status: newStatus,
        ...(newStatus === "PICKUP_IN_PROGRESS" && { pickedUpAt: now }),
        ...(newStatus === "DELIVERED" && { deliveredAt: now }),
      },
    });

    await tx.statusHistory.create({
      data: {
        entityType: EntityType.DELIVERY,
        entityId: id,
        oldStatus: delivery.status,
        newStatus,
        changedByUserId: userId,
        note: note ?? null,
      },
    });

    await syncOrderWithDelivery(tx, delivery.orderId, newStatus, userId);

    // Auto-create a transporter payout when delivery is completed
    if (newStatus === "DELIVERED" && delivery.transporterId) {
      const deliveryFee = Number(delivery.order.deliveryFee ?? 0);
      const transporterFee = Number(delivery.transporterFee) > 0
        ? Number(delivery.transporterFee)
        : Math.round(deliveryFee * TRANSPORTER_FEE_RATE);

      if (transporterFee > 0) {
        const existingPayout = await tx.transporterPayout.findUnique({
          where: { deliveryId: id },
        });
        if (!existingPayout) {
          await tx.transporterPayout.create({
            data: {
              deliveryId: id,
              transporterId: delivery.transporterId,
              amount: transporterFee,
              currency: delivery.order.currency ?? "XAF",
              status: PayoutStatus.PENDING,
              notes: `Rémunération pour la livraison ${id}`,
            },
          });

          // Update transporterFee on delivery if not already set
          if (Number(delivery.transporterFee) === 0) {
            await tx.delivery.update({
              where: { id },
              data: { transporterFee },
            });
          }
        }
      }
    }

    return updated;
  });

  return NextResponse.json({ delivery: updatedDelivery });
}
