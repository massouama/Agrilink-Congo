import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canViewInvoice, canChangeInvoiceStatus } from "@/lib/permissions";
import { isValidInvoiceTransition } from "@/lib/status-transitions";
import { InvoiceStatus, EntityType } from "@prisma/client";
import { z } from "zod";

const statusUpdateSchema = z.object({
  status: z.nativeEnum(InvoiceStatus),
  note: z.string().optional(),
});

// PATCH /api/invoices/[id]/status
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const invoice = await prisma.invoice.findUnique({
    where: { id: params.id },
    select: { id: true, status: true, buyerId: true, producerId: true, dueAt: true },
  });

  if (!invoice) {
    return NextResponse.json({ error: "Facture introuvable" }, { status: 404 });
  }

  if (!canViewInvoice(session, invoice)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = statusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides", details: parsed.error.errors }, { status: 400 });
  }

  const { status: newStatus, note } = parsed.data;
  const currentStatus = invoice.status;

  // Validate transition logic
  if (!isValidInvoiceTransition(currentStatus, newStatus)) {
    return NextResponse.json(
      { error: `Transition de statut invalide: ${currentStatus} → ${newStatus}` },
      { status: 400 }
    );
  }

  // Check role-based permission for this specific transition
  if (!canChangeInvoiceStatus(session, currentStatus, newStatus)) {
    return NextResponse.json({ error: "Non autorisé à effectuer ce changement de statut" }, { status: 403 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const inv = await tx.invoice.update({
      where: { id: params.id },
      data: { status: newStatus },
    });

    await tx.statusHistory.create({
      data: {
        entityType: EntityType.INVOICE,
        entityId: inv.id,
        oldStatus: currentStatus,
        newStatus,
        changedByUserId: session.user.id,
        note,
      },
    });

    return inv;
  });

  return NextResponse.json({ invoice: updated });
}
