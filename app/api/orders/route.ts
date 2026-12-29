import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildOrderFilters } from "@/lib/permissions";
import { OrderStatus, EntityType } from "@prisma/client";
import { generateOrderNumber } from "@/lib/utils";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { z } from "zod";

const createOrderSchema = z.object({
  producerId: z.string().min(1),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
  notes: z.string().optional(),
});

class OutOfStockError extends Error {}

// POST /api/orders - Create a new order
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  if (session.user.role !== "BUYER" && session.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Seuls les clients peuvent passer des commandes." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message ?? "Données invalides" },
      { status: 400 }
    );
  }

  const { producerId, items, notes } = parsed.data;

  // Verify producer exists
  const producer = await prisma.user.findUnique({
    where: { id: producerId, role: "PRODUCER" },
    select: { id: true, name: true },
  });
  if (!producer) {
    return NextResponse.json({ error: "Producteur introuvable." }, { status: 404 });
  }

  // Fetch and validate products
  const productIds = items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, producerId, status: "PUBLISHED" },
  });

  if (products.length !== productIds.length) {
    return NextResponse.json(
      { error: "Un ou plusieurs produits sont invalides ou indisponibles." },
      { status: 400 }
    );
  }

  // Check stock availability
  for (const item of items) {
    const product = products.find((p) => p.id === item.productId)!;
    if (item.quantity > product.stock) {
      return NextResponse.json(
        {
          error: `Stock insuffisant pour "${product.name}" (disponible : ${product.stock} ${product.unit}).`,
        },
        { status: 400 }
      );
    }
  }

  // Build line items
  const orderItems = items.map((item) => {
    const product = products.find((p) => p.id === item.productId)!;
    const unitPrice = Number(product.price);
    return {
      productId: item.productId,
      quantity: item.quantity,
      unitPrice,
      total: unitPrice * item.quantity,
    };
  });

  const subtotal = orderItems.reduce((acc, i) => acc + i.total, 0);
  const commission = Math.round(subtotal * 0.05);
  const deliveryFee = 0;
  const totalAmount = subtotal + commission + deliveryFee;

  const order = await prisma.$transaction(async (tx) => {
    // Reserve the goods; the stock condition stops two buyers taking the same ones.
    // Sorted so that two simultaneous orders lock the products in the same order.
    for (const item of [...items].sort((a, b) => a.productId.localeCompare(b.productId))) {
      const { count } = await tx.product.updateMany({
        where: { id: item.productId, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      });
      // Throwing rolls back the products already reserved above.
      if (count === 0) throw new OutOfStockError();
    }

    const created = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        buyerId: session.user.id,
        producerId,
        status: "PENDING",
        subtotal,
        deliveryFee,
        commission,
        totalAmount,
        currency: "XAF",
        notes: notes ?? null,
        items: { create: orderItems },
      },
      include: {
        items: {
          include: { product: { select: { name: true, unit: true } } },
        },
        buyer: { select: { name: true, email: true } },
        producer: { select: { name: true } },
      },
    });

    await tx.statusHistory.create({
      data: {
        entityType: EntityType.ORDER,
        entityId: created.id,
        oldStatus: null,
        newStatus: "PENDING",
        changedByUserId: session.user.id,
        note: "Commande créée par l'acheteur",
      },
    });

    return created;
  }).catch((error) => {
    if (error instanceof OutOfStockError) return null;
    throw error;
  });

  if (!order) {
    return NextResponse.json(
      { error: "Un produit vient d'être vendu et le stock ne suffit plus. Actualisez la page." },
      { status: 409 }
    );
  }

  // Send confirmation email (non-blocking — failure must not break the response)
  let deliveryInfo: { firstName?: string; lastName?: string; phone?: string; address?: string; city?: string } | undefined;
  if (notes) {
    try {
      const parsed = JSON.parse(notes) as { delivery?: typeof deliveryInfo };
      deliveryInfo = parsed.delivery;
    } catch { /* plain text notes */ }
  }

  sendOrderConfirmationEmail({
    buyerName: order.buyer.name,
    buyerEmail: order.buyer.email,
    orderNumber: order.orderNumber,
    producerName: order.producer.name,
    items: order.items.map((i) => ({
      name: i.product.name,
      quantity: i.quantity,
      unit: i.product.unit,
      unitPrice: Number(i.unitPrice),
    })),
    subtotal: Number(order.subtotal),
    commission: Number(order.commission),
    totalAmount: Number(order.totalAmount),
    currency: order.currency,
    deliveryInfo,
  });

  return NextResponse.json({ order }, { status: 201 });
}

// GET /api/orders
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") as OrderStatus | null;
  const search = searchParams.get("search");
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "20");

  const roleFilter = buildOrderFilters(session);

  const where = {
    ...roleFilter,
    ...(status && { status }),
    ...(search && {
      OR: [
        { orderNumber: { contains: search, mode: "insensitive" as const } },
        { buyer: { name: { contains: search, mode: "insensitive" as const } } },
      ],
    }),
  };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        buyer: { select: { id: true, name: true, email: true } },
        producer: { select: { id: true, name: true, email: true } },
        invoice: { select: { id: true, invoiceNumber: true, status: true } },
        delivery: { select: { id: true, status: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.order.count({ where }),
  ]);

  return NextResponse.json({
    orders,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}
