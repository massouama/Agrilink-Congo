import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkPayment } from "@/lib/cinetpay";
import { InvoiceStatus, EntityType } from "@prisma/client";

export async function POST(req: NextRequest) {
  // CinetPay notifies with a form-encoded body, not JSON.
  const transactionId = new URLSearchParams(await req.text()).get("cpm_trans_id");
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
  });

  if (!payment) return NextResponse.json({ error: "Paiement introuvable" }, { status: 404 });
  if (payment.status === "PAID") return NextResponse.json({ ok: true });

  await prisma.$transaction(async (tx) => {
    // CinetPay can send the same notification twice: only the first one may credit the invoice.
    const claimed = await tx.payment.updateMany({
      where: { id: transactionId, status: { not: "PAID" } },
      data: {
        status: "PAID",
        paidAt: new Date(),
        paymentMethod: checkResult.paymentMethod,
        transactionReference: transactionId,
      },
    });
    if (claimed.count === 0 || !payment.invoiceId) return;

    const invoice = await tx.invoice.update({
      where: { id: payment.invoiceId },
      data: { paidAmount: { increment: payment.amount } },
    });
    const newStatus: InvoiceStatus = invoice.paidAmount.gte(invoice.totalAmount)
      ? "PAID"
      : "PARTIALLY_PAID";

    await tx.invoice.update({ where: { id: invoice.id }, data: { status: newStatus } });
    await tx.statusHistory.create({
      data: {
        entityType: EntityType.INVOICE,
        entityId: invoice.id,
        oldStatus: invoice.status,
        newStatus,
        note: `Paiement CinetPay confirmé · ref: ${transactionId}`,
      },
    });
  });

  return NextResponse.json({ ok: true });
}
