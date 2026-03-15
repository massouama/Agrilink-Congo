import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildInvoiceFilters } from "@/lib/permissions";
import { InvoiceStatus } from "@prisma/client";
import { InvoiceTable } from "@/components/invoices/invoice-table";
import { Card, CardContent } from "@/components/ui/card";
import { Clock } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Factures en attente" };

export default async function PendingInvoicesPage() {
  const session = await getServerSession(authOptions);
  if (!session) return null;

  const roleFilter = buildInvoiceFilters(session);
  const where = {
    ...roleFilter,
    status: { in: [InvoiceStatus.PENDING_PAYMENT, InvoiceStatus.PARTIALLY_PAID, InvoiceStatus.ISSUED] },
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
        <div className="w-9 h-9 rounded-lg bg-yellow-50 flex items-center justify-center">
          <Clock className="w-5 h-5 text-yellow-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Factures en attente</h1>
          <p className="text-sm text-gray-500">{total} facture{total > 1 ? "s" : ""} à payer</p>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-yellow-100 bg-yellow-50">
          <CardContent className="p-4">
            <p className="text-sm text-yellow-700 font-medium">Total facturé</p>
            <p className="text-xl font-bold text-yellow-800">{formatCurrency(totalBilled)}</p>
          </CardContent>
        </Card>
        <Card className="border-yellow-100 bg-yellow-50">
          <CardContent className="p-4">
            <p className="text-sm text-yellow-700 font-medium">Déjà payé</p>
            <p className="text-xl font-bold text-yellow-800">{formatCurrency(totalPaid)}</p>
          </CardContent>
        </Card>
        <Card className="border-yellow-100 bg-yellow-50">
          <CardContent className="p-4">
            <p className="text-sm text-yellow-700 font-medium">Reste à payer</p>
            <p className="text-xl font-bold text-yellow-800">{formatCurrency(remaining)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <InvoiceTable
            invoices={invoices as any}
            emptyMessage="Aucune facture en attente"
          />
        </CardContent>
      </Card>
    </div>
  );
}
