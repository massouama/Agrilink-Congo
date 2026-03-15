import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DeliveryStatus, EntityType } from "@prisma/client";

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
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const delivery = await prisma.delivery.findUnique({
    where: { id: params.id },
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
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const delivery = await prisma.delivery.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      status: true,
      transporterId: true,
      orderId: true,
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
      where: { id: params.id },
      data: {
        status: newStatus,
        ...(newStatus === "PICKUP_IN_PROGRESS" && { pickedUpAt: now }),
        ...(newStatus === "DELIVERED" && { deliveredAt: now }),
      },
    });

    await tx.statusHistory.create({
      data: {
        entityType: EntityType.DELIVERY,
        entityId: params.id,
        oldStatus: delivery.status,
        newStatus,
        changedByUserId: userId,
        note: note ?? null,
      },
    });

    return updated;
  });

  return NextResponse.json({ delivery: updatedDelivery });
}
