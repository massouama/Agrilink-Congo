import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canRegisterPayment } from "@/lib/permissions";
import { PaymentStatus, InvoiceStatus, EntityType } from "@prisma/client";
import { sendPaymentConfirmationEmail } from "@/lib/email";
import { z } from "zod";

const createPaymentSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.number().positive(),
  paymentMethod: z.enum([
    "Airtel Money",
    "Orange Money",
    "MTN Mobile Money",
    "Flutterwave",
    "Stripe",
    "Virement bancaire",
    "Virement SWIFT",
    "Espèces",
    "Chèque",
    "Autre",
  ]),
  transactionReference: z.string().optional(),
  notes: z.string().optional(),
});

// POST /api/payments - Register a payment
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = createPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides", details: parsed.error.errors }, { status: 400 });
  }

  const { invoiceId, amount, paymentMethod, transactionReference, notes } = parsed.data;

  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      order: { select: { orderNumber: true } },
      buyer: { select: { name: true, email: true } },
    },
  });

  if (!invoice) {
    return NextResponse.json({ error: "Facture introuvable" }, { status: 404 });
  }

  if (!canRegisterPayment(session, invoice)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  // Cannot pay cancelled or refunded invoices
  if ([InvoiceStatus.CANCELLED, InvoiceStatus.REFUNDED].includes(invoice.status)) {
    return NextResponse.json(
      { error: `Impossible d'enregistrer un paiement pour une facture en statut: ${invoice.status}` },
      { status: 400 }
    );
  }

  const totalAmountNum = Number(invoice.totalAmount);
  const paidAmountNum = Number(invoice.paidAmount);
  const remaining = totalAmountNum - paidAmountNum;

  if (amount > remaining) {
    return NextResponse.json(
      { error: `Le montant dépasse le reste à payer (${remaining} ${invoice.currency})` },
      { status: 400 }
    );
  }

  const now = new Date();
  const newPaidAmount = paidAmountNum + amount;
  const isFullyPaid = newPaidAmount >= totalAmountNum;
  const newInvoiceStatus = isFullyPaid ? InvoiceStatus.PAID : InvoiceStatus.PARTIALLY_PAID;

  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        invoiceId,
        orderId: invoice.orderId,
        payerId: session.user.id,
        amount,
        currency: invoice.currency,
        paymentMethod,
        transactionReference,
        status: PaymentStatus.PAID,
        paidAt: now,
        notes,
      },
    });

    const updatedInvoice = await tx.invoice.update({
      where: { id: invoiceId },
      data: {
        paidAmount: newPaidAmount,
        status: newInvoiceStatus,
      },
    });

    await tx.statusHistory.create({
      data: {
        entityType: EntityType.PAYMENT,
        entityId: payment.id,
        oldStatus: null,
        newStatus: PaymentStatus.PAID,
        changedByUserId: session.user.id,
        note: `Paiement de ${amount} ${invoice.currency} enregistré`,
      },
    });

    if (invoice.status !== newInvoiceStatus) {
      await tx.statusHistory.create({
        data: {
          entityType: EntityType.INVOICE,
          entityId: invoiceId,
          oldStatus: invoice.status,
          newStatus: newInvoiceStatus,
          changedByUserId: session.user.id,
          note: isFullyPaid ? "Facture intégralement payée" : `Paiement partiel reçu: ${amount} ${invoice.currency}`,
        },
      });
    }

    return { payment, invoice: updatedInvoice };
  });

  // Send confirmation email to buyer (non-blocking)
  sendPaymentConfirmationEmail({
    buyerName: invoice.buyer.name,
    buyerEmail: invoice.buyer.email,
    orderNumber: invoice.order.orderNumber,
    invoiceNumber: invoice.invoiceNumber,
    amount,
    currency: invoice.currency,
    paymentMethod,
    transactionReference,
    isFullyPaid,
    remainingAmount: isFullyPaid ? 0 : remaining - amount,
  });

  return NextResponse.json(result, { status: 201 });
}

// GET /api/payments - List payments
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const invoiceId = searchParams.get("invoiceId");
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "20");

  const roleFilter =
    session.user.role === "ADMIN"
      ? {}
      : session.user.role === "BUYER"
      ? { payerId: session.user.id }
      : session.user.role === "PRODUCER"
      ? { invoice: { producerId: session.user.id } }
      : { id: "NONE" };

  const where = {
    ...roleFilter,
    ...(invoiceId && { invoiceId }),
  };

  const [payments, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      include: {
        payer: { select: { id: true, name: true, email: true } },
        invoice: { select: { invoiceNumber: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.payment.count({ where }),
  ]);

  return NextResponse.json({
    payments,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}
