import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { initiatePayment } from "@/lib/cinetpay";
import { z } from "zod";

const schema = z.object({
  invoiceId: z.string().min(1),
  orderId: z.string().min(1),
  amount: z.number().positive(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Données invalides" }, { status: 400 });

  const { invoiceId, orderId, amount } = parsed.data;

  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      buyer: { select: { name: true, email: true } },
      order: { select: { orderNumber: true } },
    },
  });

  if (!invoice) return NextResponse.json({ error: "Facture introuvable" }, { status: 404 });
  if (invoice.buyerId !== session.user.id) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const remaining = Number(invoice.totalAmount) - Number(invoice.paidAmount);
  if (amount > remaining + 1) return NextResponse.json({ error: "Montant supérieur au solde restant" }, { status: 400 });

  const payment = await prisma.payment.create({
    data: {
      invoiceId,
      orderId: invoice.orderId,
      payerId: session.user.id,
      amount,
      currency: invoice.currency,
      paymentMethod: "CinetPay Mobile Money",
      status: "INITIATED",
    },
  });

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  try {
    const result = await initiatePayment({
      transactionId: payment.id,
      amount,
      currency: invoice.currency,
      description: `Facture ${invoice.invoiceNumber} - Commande ${invoice.order.orderNumber}`,
      returnUrl: `${baseUrl}/dashboard/checkout/${orderId}/success?transaction_id=${payment.id}`,
      notifyUrl: `${baseUrl}/api/payments/webhook`,
      customerName: invoice.buyer.name,
      customerEmail: invoice.buyer.email,
    });

    return NextResponse.json({ paymentUrl: result.paymentUrl });
  } catch (err) {
    await prisma.payment.delete({ where: { id: payment.id } });
    const msg = err instanceof Error ? err.message : "Erreur CinetPay";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
