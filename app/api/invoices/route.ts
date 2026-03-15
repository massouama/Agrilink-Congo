import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildInvoiceFilters } from "@/lib/permissions";
import { InvoiceStatus, EntityType } from "@prisma/client";
import { generateInvoiceNumber } from "@/lib/utils";
import { addDays } from "date-fns";
import { z } from "zod";

const createInvoiceSchema = z.object({
  orderId: z.string().min(1),
  dueInDays: z.number().int().positive().default(30),
  notes: z.string().optional(),
});

// GET /api/invoices - List invoices with filters
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") as InvoiceStatus | null;
  const search = searchParams.get("search");
  const buyerId = searchParams.get("buyerId");
  const producerId = searchParams.get("producerId");
  const orderId = searchParams.get("orderId");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "20");
  const sortBy = searchParams.get("sortBy") ?? "issuedAt";
  const sortOrder = (searchParams.get("sortOrder") ?? "desc") as "asc" | "desc";

  const roleFilter = buildInvoiceFilters(session);

  const where: Record<string, unknown> = {
    ...roleFilter,
    ...(status && { status }),
    ...(orderId && { orderId }),
    ...(buyerId && session.user.role === "ADMIN" && { buyerId }),
    ...(producerId && session.user.role === "ADMIN" && { producerId }),
    ...(search && {
      OR: [
        { invoiceNumber: { contains: search, mode: "insensitive" } },
        { buyer: { name: { contains: search, mode: "insensitive" } } },
        { producer: { name: { contains: search, mode: "insensitive" } } },
      ],
    }),
    ...(from || to
      ? {
          issuedAt: {
            ...(from && { gte: new Date(from) }),
            ...(to && { lte: new Date(to) }),
          },
        }
      : {}),
  };

  const validSortFields: Record<string, string> = {
    issuedAt: "issuedAt",
    dueAt: "dueAt",
    totalAmount: "totalAmount",
    status: "status",
    invoiceNumber: "invoiceNumber",
  };

  const orderBy = { [validSortFields[sortBy] ?? "issuedAt"]: sortOrder };

  const [invoices, total] = await Promise.all([
    prisma.invoice.findMany({
      where,
      include: {
        buyer: { select: { id: true, name: true, email: true } },
        producer: { select: { id: true, name: true, email: true } },
        order: { select: { orderNumber: true } },
        payments: { select: { id: true, amount: true, status: true, paidAt: true } },
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.invoice.count({ where }),
  ]);

  return NextResponse.json({
    invoices,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

// POST /api/invoices - Create invoice from order
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  if (session.user.role !== "ADMIN" && session.user.role !== "PRODUCER") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createInvoiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides", details: parsed.error.errors }, { status: 400 });
  }

  const { orderId, dueInDays, notes } = parsed.data;

  // Verify order exists and is valid
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }

  // Check permissions
  if (session.user.role === "PRODUCER" && order.producerId !== session.user.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  // Can't create invoice for invalid order states
  const invalidStates = ["DRAFT", "CANCELLED", "FAILED"];
  if (invalidStates.includes(order.status)) {
    return NextResponse.json(
      { error: `Impossible de créer une facture pour une commande en statut: ${order.status}` },
      { status: 400 }
    );
  }

  // Check if invoice already exists
  const existingInvoice = await prisma.invoice.findUnique({ where: { orderId } });
  if (existingInvoice) {
    return NextResponse.json({ error: "Une facture existe déjà pour cette commande" }, { status: 400 });
  }

  const invoiceNumber = generateInvoiceNumber();
  const now = new Date();
  const dueAt = addDays(now, dueInDays);

  const invoice = await prisma.$transaction(async (tx) => {
    const inv = await tx.invoice.create({
      data: {
        invoiceNumber,
        orderId,
        buyerId: order.buyerId,
        producerId: order.producerId,
        issuedAt: now,
        dueAt,
        subtotalAmount: order.subtotal,
        deliveryAmount: order.deliveryFee,
        platformCommissionAmount: order.commission,
        taxAmount: 0,
        totalAmount: order.totalAmount,
        currency: order.currency,
        status: InvoiceStatus.ISSUED,
        notes,
      },
      include: {
        buyer: { select: { id: true, name: true, email: true } },
        producer: { select: { id: true, name: true, email: true } },
        order: { select: { orderNumber: true } },
      },
    });

    await tx.statusHistory.create({
      data: {
        entityType: EntityType.INVOICE,
        entityId: inv.id,
        oldStatus: null,
        newStatus: InvoiceStatus.ISSUED,
        changedByUserId: session.user.id,
        note: "Facture créée et émise",
      },
    });

    return inv;
  });

  return NextResponse.json({ invoice }, { status: 201 });
}
