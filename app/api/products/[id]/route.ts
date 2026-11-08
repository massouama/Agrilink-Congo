import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductStatus } from "@prisma/client";
import { z } from "zod";

const updateProductSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  price: z.number().positive().optional(),
  stock: z.number().int().min(0).optional(),
  unit: z.string().min(1).optional(),
  imageUrl: z.string().url().optional().nullable(),
});

async function getProductAndCheckOwner(
  id: string,
  userId: string,
  role: string
) {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) return { product: null, forbidden: false };
  if (role !== "ADMIN" && product.producerId !== userId) {
    return { product, forbidden: true };
  }
  return { product, forbidden: false };
}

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

  const product = await prisma.product.findUnique({
    where: { id: id },
    include: { producer: { select: { id: true, name: true, city: true } } },
  });

  if (!product) return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  return NextResponse.json({ product });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { id } = await params;
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { product, forbidden } = await getProductAndCheckOwner(
    id, session.user.id, session.user.role
  );
  if (!product) return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  if (forbidden) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const body = await req.json();
  const parsed = updateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0]?.message ?? "Données invalides" }, { status: 400 });
  }

  const updated = await prisma.product.update({
    where: { id: id },
    data: parsed.data,
    include: { producer: { select: { id: true, name: true, city: true } } },
  });

  return NextResponse.json({ product: updated });
}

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

  const { product, forbidden } = await getProductAndCheckOwner(
    id, session.user.id, session.user.role
  );
  if (!product) return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  if (forbidden) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const body = await req.json();
  const newStatus = body.status as ProductStatus | undefined;

  // Allow stock-only update (no status needed)
  if (body.stock !== undefined && newStatus === undefined) {
    const updated = await prisma.product.update({
      where: { id: id },
      data: { stock: parseInt(body.stock) },
    });
    return NextResponse.json({ product: updated });
  }

  const validStatuses: ProductStatus[] = ["DRAFT", "PENDING_REVIEW", "PUBLISHED", "ARCHIVED"];
  if (!newStatus || !validStatuses.includes(newStatus)) {
    return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
  }

  const updated = await prisma.product.update({
    where: { id: id },
    data: { status: newStatus },
  });

  return NextResponse.json({ product: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { id } = await params;
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { product, forbidden } = await getProductAndCheckOwner(
    id, session.user.id, session.user.role
  );
  if (!product) return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  if (forbidden) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  // Can only delete DRAFT or ARCHIVED products
  if (!["DRAFT", "ARCHIVED"].includes(product.status)) {
    return NextResponse.json(
      { error: "Seuls les produits en brouillon ou archivés peuvent être supprimés" },
      { status: 400 }
    );
  }

  await prisma.product.delete({ where: { id: id } });
  return NextResponse.json({ success: true });
}
