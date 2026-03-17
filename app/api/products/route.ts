import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const createProductSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  description: z.string().optional().nullable(),
  price: z.number().positive("Le prix doit être positif"),
  stock: z.number().int().min(0, "Le stock ne peut pas être négatif"),
  unit: z.string().min(1, "L'unité est requise"),
  imageUrl: z.string().url().optional().nullable(),
});

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search");
  const producerId = searchParams.get("producerId");
  const mine = searchParams.get("mine") === "true";
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "24");

  // mine=true → returns all statuses for the authenticated producer (their own catalog)
  const where =
    mine && (session.user.role === "PRODUCER" || session.user.role === "ADMIN")
      ? {
          ...(session.user.role === "PRODUCER" && { producerId: session.user.id }),
          ...(search && {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { description: { contains: search, mode: "insensitive" as const } },
            ],
          }),
        }
      : {
          status: "PUBLISHED" as const,
          stock: { gt: 0 },
          ...(search && {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { description: { contains: search, mode: "insensitive" as const } },
              { producer: { name: { contains: search, mode: "insensitive" as const } } },
            ],
          }),
          ...(producerId && { producerId }),
        };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        producer: { select: { id: true, name: true, city: true } },
      },
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return NextResponse.json({
    products,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  if (session.user.role !== "PRODUCER" && session.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Seuls les producteurs peuvent créer des produits" },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message ?? "Données invalides" },
      { status: 400 }
    );
  }

  const product = await prisma.product.create({
    data: {
      ...parsed.data,
      producerId: session.user.id,
      status: "DRAFT",
    },
    include: { producer: { select: { id: true, name: true, city: true } } },
  });

  return NextResponse.json({ product }, { status: 201 });
}
