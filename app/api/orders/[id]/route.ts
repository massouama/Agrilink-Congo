import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canViewOrder } from "@/lib/permissions";

// GET /api/orders/[id]
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { id } = await params;
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const order = await prisma.order.findUnique({
    where: { id: id },
    include: {
      buyer: { select: { id: true, name: true, email: true, phone: true, address: true, city: true } },
      producer: { select: { id: true, name: true, email: true, phone: true, address: true, city: true } },
      items: {
        include: {
          product: { select: { id: true, name: true, unit: true, imageUrl: true } },
        },
      },
      invoice: {
        select: {
          id: true,
          invoiceNumber: true,
          status: true,
          totalAmount: true,
          paidAmount: true,
          dueAt: true,
        },
      },
      delivery: {
        include: {
          transporter: { select: { id: true, name: true, phone: true } },
        },
      },
      payments: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }

  if (!canViewOrder(session, order)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  return NextResponse.json({ order });
}
