import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkPayment } from "@/lib/cinetpay";
import { InvoiceStatus, EntityType } from "@prisma/client";

export async function POST(req: NextRequest) {
  let body: Record<string, string>;
  try {
    body = await req.json() as Record<string, string>;
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const transactionId = body.cpm_trans_id;
  if (!transactionId) return NextResponse.json({ error: "Missing cpm_trans_id" }, { status: 400 });

  let checkResult: { status: string; paymentMethod: string };
  try {
    checkResult = await checkPayment(transactionId);
  } catch {
    return NextResponse.json({ error: "Vérification CinetPay échouée" }, { status: 400 });
  }

  if (checkResult.status !== "ACCEPTED") {
    await prisma.payment.updateMany({
      where: { id: transactionId, status: { in: ["INITIATED", "PENDING"] } },
      data: { status: "FAILED" },
    });
    return NextResponse.json({ ok: true });
  }

  const payment = await prisma.payment.findUnique({
    where: { id: transactionId },
    include: { invoice: true },
  });

  if (!payment) return NextResponse.json({ error: "Paiement introuvable" }, { status: 404 });
  if (payment.status === "PAID") return NextResponse.json({ ok: true });

  await prisma.payment.update({
    where: { id: transactionId },
    data: {
      status: "PAID",
      paidAt: new Date(),
      paymentMethod: checkResult.paymentMethod,
      transactionReference: transactionId,
    },
  });

  if (payment.invoice) {
    const newPaid = Number(payment.invoice.paidAmount) + Number(payment.amount);
    const total = Number(payment.invoice.totalAmount);
    const newStatus: InvoiceStatus = newPaid >= total ? "PAID" : "PARTIALLY_PAID";

    await prisma.invoice.update({
      where: { id: payment.invoice.id },
      data: { paidAmount: newPaid, status: newStatus },
    });

    await prisma.statusHistory.create({
      data: {
        entityType: EntityType.INVOICE,
        entityId: payment.invoice.id,
        oldStatus: payment.invoice.status,
        newStatus,
        note: `Paiement CinetPay confirmé · ref: ${transactionId}`,
      },
    });
  }

  return NextResponse.json({ ok: true });
}
