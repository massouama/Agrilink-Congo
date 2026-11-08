import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PayoutStatus } from "@prisma/client";
import { z } from "zod";

const updatePayoutSchema = z.object({
  status: z.enum(["PROCESSING", "PAID", "FAILED"]),
  paymentMethod: z.string().optional(),
  reference: z.string().optional(),
  notes: z.string().optional(),
});

// PATCH /api/payouts/[id] - Admin updates payout status
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { id } = await params;
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Réservé aux administrateurs" }, { status: 403 });
  }

  const db = prisma as any;
  if (!db.transporterPayout) {
    return NextResponse.json({ error: "Fonctionnalité non disponible (migration requise)" }, { status: 503 });
  }

  const payout = await db.transporterPayout.findUnique({
    where: { id: id },
  });

  if (!payout) {
    return NextResponse.json({ error: "Virement introuvable" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = updatePayoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const { status, paymentMethod, reference, notes } = parsed.data;

  const updated = await db.transporterPayout.update({
    where: { id: id },
    data: {
      status: status as PayoutStatus,
      ...(paymentMethod && { paymentMethod }),
      ...(reference && { reference }),
      ...(notes && { notes }),
      ...(status === "PAID" && { processedAt: new Date() }),
    },
    include: {
      transporter: { select: { id: true, name: true, email: true } },
      delivery: { select: { id: true, order: { select: { orderNumber: true } } } },
    },
  });

  return NextResponse.json({ payout: updated });
}

// GET /api/payouts/[id] - Get payout detail
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { id } = await params;
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const db2 = prisma as any;
  if (!db2.transporterPayout) {
    return NextResponse.json({ error: "Fonctionnalité non disponible (migration requise)" }, { status: 503 });
  }

  const payout = await db2.transporterPayout.findUnique({
    where: { id: id },
    include: {
      transporter: { select: { id: true, name: true, email: true, phone: true } },
      delivery: {
        select: {
          id: true,
          deliveredAt: true,
          pickupAddress: true,
          deliveryAddress: true,
          order: { select: { orderNumber: true, buyer: { select: { name: true } } } },
        },
      },
    },
  });

  if (!payout) {
    return NextResponse.json({ error: "Virement introuvable" }, { status: 404 });
  }

  const { role, id: userId } = session.user;
  if (role !== "ADMIN" && !(role === "TRANSPORTER" && payout.transporterId === userId)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  return NextResponse.json({ payout });
}
