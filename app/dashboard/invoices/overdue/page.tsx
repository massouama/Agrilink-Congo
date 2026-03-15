import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildInvoiceFilters } from "@/lib/permissions";
import { InvoiceStatus } from "@prisma/client";
import { InvoiceTable } from "@/components/invoices/invoice-table";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Factures en retard" };

export default async function OverdueInvoicesPage() {
  const session = await getServerSession(authOptions);
  if (!session) return null;

  const roleFilter = buildInvoiceFilters(session);

  // Overdue = explicitly OVERDUE or PENDING_PAYMENT past due date
  const now = new Date();
  const where = {
    ...roleFilter,
    OR: [
      { status: InvoiceStatus.OVERDUE },
      {
        status: InvoiceStatus.PENDING_PAYMENT,
        dueAt: { lt: now },
      },
    ],
  };

  const [invoices, total, amounts] = await Promise.all([
    prisma.invoice.findMany({
      where,
      include: {
        buyer: { select: { id: true, name: true, email: true } },
        producer: { select: { id: true, name: true, email: true } },
        order: { select: { orderNumber: true } },
        payments: { select: { id: true, amount: true, status: true } },
      },
      orderBy: { dueAt: "asc" },
      take: 50,
    }),
    prisma.invoice.count({ where }),
    prisma.invoice.aggregate({
      where,
      _sum: { totalAmount: true, paidAmount: true },
    }),
  ]);

  const totalBilled = Number(amounts._sum.totalAmount ?? 0);
  const totalPaid = Number(amounts._sum.paidAmount ?? 0);
  const remaining = totalBilled - totalPaid;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center">
          <AlertTriangle className="w-5 h-5 text-red-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Factures en retard</h1>
          <p className="text-sm text-red-500 font-medium">
            {total} facture{total > 1 ? "s" : ""} en retard de paiement
          </p>
        </div>
      </div>

      {total > 0 && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-red-800">Attention requise</p>
            <p className="text-sm text-red-600">
              Ces factures sont en retard de paiement. Contactez les acheteurs concernés ou marquez-les comme contestées si nécessaire.
            </p>
          </div>
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-red-100 bg-red-50">
          <CardContent className="p-4">
            <p className="text-sm text-red-700 font-medium">Total en retard</p>
            <p className="text-xl font-bold text-red-800">{formatCurrency(totalBilled)}</p>
          </CardContent>
        </Card>
        <Card className="border-red-100 bg-red-50">
          <CardContent className="p-4">
            <p className="text-sm text-red-700 font-medium">Partiellement payé</p>
            <p className="text-xl font-bold text-red-800">{formatCurrency(totalPaid)}</p>
          </CardContent>
        </Card>
        <Card className="border-red-100 bg-red-50">
          <CardContent className="p-4">
            <p className="text-sm text-red-700 font-medium">Reste à recouvrer</p>
            <p className="text-xl font-bold text-red-800">{formatCurrency(remaining)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <InvoiceTable
            invoices={invoices as any}
            emptyMessage="Aucune facture en retard"
          />
        </CardContent>
      </Card>
    </div>
  );
}
