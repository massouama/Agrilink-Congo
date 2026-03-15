import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EntityType } from "@prisma/client";

// GET /api/status-history/[entityType]/[entityId]
export async function GET(
  req: NextRequest,
  { params }: { params: { entityType: string; entityId: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const entityType = params.entityType.toUpperCase() as EntityType;
  const validTypes = Object.values(EntityType);
  if (!validTypes.includes(entityType)) {
    return NextResponse.json({ error: "Type d'entité invalide" }, { status: 400 });
  }

  // Verify access based on entity type
  const entityId = params.entityId;

  if (entityType === EntityType.INVOICE) {
    const invoice = await prisma.invoice.findUnique({
      where: { id: entityId },
      select: { buyerId: true, producerId: true },
    });
    if (!invoice) return NextResponse.json({ error: "Facture introuvable" }, { status: 404 });
    if (
      session.user.role !== "ADMIN" &&
      invoice.buyerId !== session.user.id &&
      invoice.producerId !== session.user.id
    ) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }
  } else if (entityType === EntityType.ORDER) {
    const order = await prisma.order.findUnique({
      where: { id: entityId },
      select: { buyerId: true, producerId: true },
    });
    if (!order) return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
    if (
      session.user.role !== "ADMIN" &&
      order.buyerId !== session.user.id &&
      order.producerId !== session.user.id
    ) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }
  } else if (entityType === EntityType.DELIVERY) {
    const delivery = await prisma.delivery.findUnique({
      where: { id: entityId },
      include: { order: { select: { buyerId: true, producerId: true } } },
    });
    if (!delivery) return NextResponse.json({ error: "Livraison introuvable" }, { status: 404 });
    if (
      session.user.role !== "ADMIN" &&
      delivery.transporterId !== session.user.id &&
      delivery.order.buyerId !== session.user.id &&
      delivery.order.producerId !== session.user.id
    ) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }
  }

  const history = await prisma.statusHistory.findMany({
    where: { entityType, entityId },
    include: {
      changedBy: { select: { id: true, name: true, role: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ history });
}
