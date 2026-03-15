import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canViewInvoice } from "@/lib/permissions";
import { renderToBuffer } from "@react-pdf/renderer";
import { InvoicePDFDocument } from "@/lib/pdf";

// GET /api/invoices/[id]/pdf - Download invoice PDF
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const invoice = await prisma.invoice.findUnique({
    where: { id: params.id },
    include: {
      buyer: true,
      producer: true,
      order: {
        include: {
          items: {
            include: {
              product: { select: { name: true, unit: true } },
            },
          },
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

  try {
    const pdfBuffer = await renderToBuffer(InvoicePDFDocument({ invoice }));

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="facture-${invoice.invoiceNumber}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("PDF generation error:", error);
    return NextResponse.json({ error: "Erreur lors de la génération du PDF" }, { status: 500 });
  }
}
