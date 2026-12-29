import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canViewOrder } from "@/lib/permissions";
import { applyOrderSideEffects } from "@/lib/order-fulfilment";
import { isValidOrderTransition } from "@/lib/status-transitions";
import { OrderStatus, EntityType } from "@prisma/client";
import { z } from "zod";

const statusUpdateSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  note: z.string().optional(),
});

// PATCH /api/orders/[id]/status
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const order = await prisma.order.findUnique({
    where: { id },
    select: { id: true, status: true, buyerId: true, producerId: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }

  if (!canViewOrder(session, order)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  // Only admin and producer can change order status
  if (session.user.role !== "ADMIN" && session.user.role !== "PRODUCER") {
    return NextResponse.json({ error: "Non autorisé à changer le statut de commande" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = statusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides", details: parsed.error.errors }, { status: 400 });
  }

  const { status: newStatus, note } = parsed.data;
  const currentStatus = order.status;

  if (!isValidOrderTransition(currentStatus, newStatus)) {
    return NextResponse.json(
      { error: `Transition de statut invalide: ${currentStatus} → ${newStatus}` },
      { status: 400 }
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const o = await tx.order.update({
      where: { id },
      data: { status: newStatus },
    });

    await tx.statusHistory.create({
      data: {
        entityType: EntityType.ORDER,
        entityId: o.id,
        oldStatus: currentStatus,
        newStatus,
        changedByUserId: session.user.id,
        note,
      },
    });

    await applyOrderSideEffects(tx, id, newStatus, session.user.id);

    return o;
  });

  return NextResponse.json({ order: updated });
}
