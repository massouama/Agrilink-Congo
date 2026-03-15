import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildInvoiceFilters, buildOrderFilters } from "@/lib/permissions";
import { InvoiceStatus, OrderStatus } from "@prisma/client";
import { InvoiceKPICards } from "@/components/invoices/invoice-kpi-cards";
import { InvoiceTable } from "@/components/invoices/invoice-table";
import { StatusBadge } from "@/components/status/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import { AlertTriangle, TrendingUp } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tableau de bord" };

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session) return null;

  const invoiceFilter = buildInvoiceFilters(session);
  const orderFilter = buildOrderFilters(session);

  const [
    totalInvoices,
    paidInvoices,
    pendingInvoices,
    overdueInvoices,
    disputedInvoices,
    draftInvoices,
    invoiceAmounts,
    pendingOrders,
    processingOrders,
    deliveredOrders,
    disputedOrders,
    recentInvoices,
    actionRequired,
  ] = await Promise.all([
    prisma.invoice.count({ where: invoiceFilter }),
    prisma.invoice.count({ where: { ...invoiceFilter, status: InvoiceStatus.PAID } }),
    prisma.invoice.count({ where: { ...invoiceFilter, status: InvoiceStatus.PENDING_PAYMENT } }),
    prisma.invoice.count({ where: { ...invoiceFilter, status: InvoiceStatus.OVERDUE } }),
    prisma.invoice.count({ where: { ...invoiceFilter, status: InvoiceStatus.DISPUTED } }),
    prisma.invoice.count({ where: { ...invoiceFilter, status: InvoiceStatus.DRAFT } }),
    prisma.invoice.aggregate({
      where: invoiceFilter,
      _sum: { totalAmount: true, paidAmount: true, platformCommissionAmount: true },
    }),
    prisma.order.count({ where: { ...orderFilter, status: OrderStatus.PENDING } }),
    prisma.order.count({
      where: {
        ...orderFilter,
        status: { in: [OrderStatus.PROCESSING, OrderStatus.IN_TRANSIT, OrderStatus.IN_PICKUP] },
      },
    }),
    prisma.order.count({ where: { ...orderFilter, status: OrderStatus.DELIVERED } }),
    prisma.order.count({ where: { ...orderFilter, status: OrderStatus.DISPUTED } }),
    prisma.invoice.findMany({
      where: invoiceFilter,
      include: {
        buyer: { select: { id: true, name: true, email: true } },
        producer: { select: { id: true, name: true, email: true } },
        order: { select: { orderNumber: true } },
      },
      orderBy: { issuedAt: "desc" },
      take: 5,
    }),
    prisma.invoice.findMany({
      where: {
        ...invoiceFilter,
        status: { in: [InvoiceStatus.OVERDUE, InvoiceStatus.DISPUTED] },
      },
      include: {
        buyer: { select: { name: true } },
        order: { select: { orderNumber: true } },
      },
      orderBy: { dueAt: "asc" },
      take: 5,
    }),
  ]);

  const kpiData = {
    invoices: {
      total: totalInvoices,
      paid: paidInvoices,
      pending: pendingInvoices,
      overdue: overdueInvoices,
      disputed: disputedInvoices,
      draft: draftInvoices,
    },
    amounts: {
      totalBilled: Number(invoiceAmounts._sum.totalAmount ?? 0),
      totalPaid: Number(invoiceAmounts._sum.paidAmount ?? 0),
      totalPending: Number(invoiceAmounts._sum.totalAmount ?? 0) - Number(invoiceAmounts._sum.paidAmount ?? 0),
      totalCommission: Number(invoiceAmounts._sum.platformCommissionAmount ?? 0),
    },
    orders: {
      pending: pendingOrders,
      processing: processingOrders,
      delivered: deliveredOrders,
      disputed: disputedOrders,
    },
  };

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
        <p className="text-gray-500 text-sm mt-1">
          Bienvenue, {session.user.name} — Vue d'ensemble de vos activités
        </p>
      </div>

      {/* KPI Cards */}
      <InvoiceKPICards data={kpiData} />

      {/* Action Required */}
      {actionRequired.length > 0 && (
        <Card className="border-red-200 bg-red-50/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="w-5 h-5" />
              Action requise ({actionRequired.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {actionRequired.map((inv) => (
                <Link
                  key={inv.id}
                  href={`/dashboard/invoices/${inv.id}`}
                  className="flex items-center justify-between p-3 bg-white rounded-lg border border-red-100 hover:border-red-300 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="w-4 h-4 text-red-500" />
                    <div>
                      <div className="font-medium text-gray-900 text-sm">{inv.invoiceNumber}</div>
                      <div className="text-xs text-gray-400">
                        {inv.order.orderNumber} — Échéance: {formatDate(inv.dueAt)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-900">
                      {formatCurrency(inv.totalAmount, inv.currency)}
                    </span>
                    <StatusBadge status={inv.status} type="invoice" />
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent invoices */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-green-600" />
            Dernières factures
          </CardTitle>
          <Link
            href="/dashboard/invoices"
            className="text-sm text-green-600 hover:text-green-700 font-medium"
          >
            Voir toutes →
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          <InvoiceTable
            invoices={recentInvoices as any}
            emptyMessage="Aucune facture récente"
          />
        </CardContent>
      </Card>
    </div>
  );
}
