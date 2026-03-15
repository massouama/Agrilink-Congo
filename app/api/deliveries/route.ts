import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildDeliveryFilters } from "@/lib/permissions";
import { DeliveryStatus } from "@prisma/client";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") as DeliveryStatus | null;
  const search = searchParams.get("search");
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "20");

  const roleFilter = buildDeliveryFilters(session);

  const where = {
    ...roleFilter,
    ...(status && { status }),
    ...(search && {
      OR: [
        { order: { orderNumber: { contains: search, mode: "insensitive" as const } } },
        { transporter: { name: { contains: search, mode: "insensitive" as const } } },
      ],
    }),
  };

  const [deliveries, total] = await Promise.all([
    prisma.delivery.findMany({
      where,
      include: {
        order: {
          select: {
            orderNumber: true,
            buyer: { select: { id: true, name: true } },
            producer: { select: { id: true, name: true } },
          },
        },
        transporter: { select: { id: true, name: true, email: true, phone: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.delivery.count({ where }),
  ]);

  return NextResponse.json({
    deliveries,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}
