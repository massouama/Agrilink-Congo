import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canViewInvoice } from "@/lib/permissions";

// GET /api/invoices/[id] - Get invoice detail
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { id } = await params;
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const invoice = await prisma.invoice.findUnique({
    where: { id: id },
    include: {
      buyer: { select: { id: true, name: true, email: true, phone: true, address: true, city: true, country: true } },
      producer: { select: { id: true, name: true, email: true, phone: true, address: true, city: true, country: true } },
      order: {
        include: {
          items: {
            include: {
              product: { select: { id: true, name: true, unit: true } },
            },
          },
        },
      },
      payments: {
        orderBy: { createdAt: "desc" },
        include: {
          payer: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!invoice) {
    return NextResponse.json({ error: "Facture introuvable" }, { status: 404 });
  }

  if (!canViewInvoice(session, invoice)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  return NextResponse.json({ invoice });
}
