import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PayoutStatus } from "@prisma/client";

// GET /api/payouts - List payouts (admin sees all, transporter sees own)
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { role, id: userId } = session.user;
  if (role !== "ADMIN" && role !== "TRANSPORTER") {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") as PayoutStatus | null;
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "20");

  const where = {
    ...(role === "TRANSPORTER" ? { transporterId: userId } : {}),
    ...(status ? { status } : {}),
  };

  const [payouts, total, aggregate] = await Promise.all([
    prisma.transporterPayout.findMany({
      where,
      include: {
        transporter: { select: { id: true, name: true, email: true, phone: true } },
        delivery: {
          select: {
            id: true,
            deliveredAt: true,
            order: { select: { orderNumber: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.transporterPayout.count({ where }),
    prisma.transporterPayout.aggregate({
      where,
      _sum: { amount: true },
    }),
  ]);

  const pendingWhere = { ...where, status: PayoutStatus.PENDING };
  const paidWhere = { ...where, status: PayoutStatus.PAID };

  const [pendingTotal, paidTotal] = await Promise.all([
    prisma.transporterPayout.aggregate({ where: pendingWhere, _sum: { amount: true } }),
    prisma.transporterPayout.aggregate({ where: paidWhere, _sum: { amount: true } }),
  ]);

  return NextResponse.json({
    payouts,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    summary: {
      totalAmount: Number(aggregate._sum.amount ?? 0),
      pendingAmount: Number(pendingTotal._sum.amount ?? 0),
      paidAmount: Number(paidTotal._sum.amount ?? 0),
    },
  });
}
