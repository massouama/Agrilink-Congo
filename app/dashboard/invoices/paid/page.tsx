import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildInvoiceFilters } from "@/lib/permissions";
import { InvoiceStatus } from "@prisma/client";
import { InvoiceTable } from "@/components/invoices/invoice-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Factures payées" };

export default async function PaidInvoicesPage() {
  const session = await getServerSession(authOptions);
  if (!session) return null;

  const roleFilter = buildInvoiceFilters(session);
  const where = { ...roleFilter, status: InvoiceStatus.PAID };

  const [invoices, total, amounts] = await Promise.all([
    prisma.invoice.findMany({
      where,
      include: {
        buyer: { select: { id: true, name: true, email: true } },
        producer: { select: { id: true, name: true, email: true } },
        order: { select: { orderNumber: true } },
        payments: { select: { id: true, amount: true, status: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 50,
    }),
    prisma.invoice.count({ where }),
    prisma.invoice.aggregate({
      where,
      _sum: { totalAmount: true, paidAmount: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center">
          <CheckCircle2 className="w-5 h-5 text-green-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Factures payées</h1>
          <p className="text-sm text-gray-500">{total} facture{total > 1 ? "s" : ""} intégralement réglée{total > 1 ? "s" : ""}</p>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="border-green-100 bg-green-50">
          <CardContent className="p-4">
            <p className="text-sm text-green-700 font-medium">Total encaissé</p>
            <p className="text-2xl font-bold text-green-800">
              {formatCurrency(Number(amounts._sum.totalAmount ?? 0))}
            </p>
          </CardContent>
        </Card>
        <Card className="border-green-100 bg-green-50">
          <CardContent className="p-4">
            <p className="text-sm text-green-700 font-medium">Nombre de factures</p>
            <p className="text-2xl font-bold text-green-800">{total}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <InvoiceTable
            invoices={invoices as any}
            emptyMessage="Aucune facture payée"
          />
        </CardContent>
      </Card>
    </div>
  );
}
