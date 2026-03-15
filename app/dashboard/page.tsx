import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildInvoiceFilters, buildOrderFilters, buildDeliveryFilters } from "@/lib/permissions";
import { InvoiceStatus, OrderStatus, DeliveryStatus } from "@prisma/client";
import { InvoiceKPICards } from "@/components/invoices/invoice-kpi-cards";
import { InvoiceTable } from "@/components/invoices/invoice-table";
import { StatusBadge } from "@/components/status/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PayoutStatus } from "@prisma/client";
import { AlertTriangle, TrendingUp, Truck, CheckCircle, Clock, MapPin, ArrowRight, Wallet } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tableau de bord" };

// ─── Transporter dashboard ────────────────────────────────────────────────────

async function TransporterDashboard({ userId }: { userId: string }) {
  const deliveryFilter = { transporterId: userId };

  const [active, delivered, failed, todayDeliveries, urgentDeliveries] = await Promise.all([
    prisma.delivery.count({
      where: {
        ...deliveryFilter,
        status: { in: [DeliveryStatus.ASSIGNED, DeliveryStatus.ACCEPTED, DeliveryStatus.PICKUP_IN_PROGRESS, DeliveryStatus.COLLECTED, DeliveryStatus.ON_ROUTE] },
      },
    }),
    prisma.delivery.count({ where: { ...deliveryFilter, status: DeliveryStatus.DELIVERED } }),
    prisma.delivery.count({ where: { ...deliveryFilter, status: DeliveryStatus.FAILED } }),
    prisma.delivery.findMany({
      where: {
        ...deliveryFilter,
        status: { in: [DeliveryStatus.ASSIGNED, DeliveryStatus.ACCEPTED, DeliveryStatus.PICKUP_IN_PROGRESS, DeliveryStatus.COLLECTED, DeliveryStatus.ON_ROUTE] },
      },
      include: {
        order: {
          select: {
            orderNumber: true,
            buyer: { select: { name: true, phone: true } },
          },
        },
      },
      orderBy: { scheduledAt: "asc" },
      take: 10,
    }),
    prisma.delivery.findMany({
      where: {
        ...deliveryFilter,
        status: DeliveryStatus.ASSIGNED,
      },
      include: {
        order: { select: { orderNumber: true, buyer: { select: { name: true } } } },
      },
      orderBy: { createdAt: "asc" },
      take: 3,
    }),
  ]);

  // TransporterPayout queries — guarded until migration is applied
  const db = prisma as any;
  let totalEarnings = 0;
  let pendingEarningsAmount = 0;
  if (db.transporterPayout) {
    const [earningsSummary, pendingEarnings] = await Promise.all([
      db.transporterPayout.aggregate({ where: { transporterId: userId }, _sum: { amount: true } }),
      db.transporterPayout.aggregate({
        where: { transporterId: userId, status: { in: ["PENDING", "PROCESSING"] } },
        _sum: { amount: true },
      }),
    ]);
    totalEarnings = Number(earningsSummary._sum.amount ?? 0);
    pendingEarningsAmount = Number(pendingEarnings._sum.amount ?? 0);
  }

  const STATUS_LABEL: Record<string, string> = {
    ASSIGNED: "Nouvelle mission",
    ACCEPTED: "Acceptée",
    PICKUP_IN_PROGRESS: "Collecte en cours",
    COLLECTED: "Collectée",
    ON_ROUTE: "En route",
  };

  const STATUS_COLOR: Record<string, string> = {
    ASSIGNED: "bg-yellow-50 text-yellow-700 border-yellow-200",
    ACCEPTED: "bg-blue-50 text-blue-700 border-blue-200",
    PICKUP_IN_PROGRESS: "bg-orange-50 text-orange-700 border-orange-200",
    COLLECTED: "bg-purple-50 text-purple-700 border-purple-200",
    ON_ROUTE: "bg-indigo-50 text-indigo-700 border-indigo-200",
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Mes missions</h1>
        <p className="text-gray-500 text-sm mt-1">Tableau de bord transporteur</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-500">En cours</p>
              <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
                <Truck className="w-4 h-4 text-blue-600" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-gray-900">{active}</p>
            <p className="text-xs text-gray-400 mt-1">mission{active > 1 ? "s" : ""} active{active > 1 ? "s" : ""}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-500">Livrées</p>
              <div className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-4 h-4 text-green-600" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-gray-900">{delivered}</p>
            <p className="text-xs text-gray-400 mt-1">livraison{delivered > 1 ? "s" : ""} effectuée{delivered > 1 ? "s" : ""}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-500">Gains totaux</p>
              <div className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center">
                <Wallet className="w-4 h-4 text-green-600" />
              </div>
            </div>
            <p className="text-xl font-extrabold text-gray-900">
              {formatCurrency(totalEarnings)}
            </p>
            <Link href="/dashboard/earnings" className="text-xs text-green-600 hover:underline mt-1 block">
              Voir mes gains →
            </Link>
          </CardContent>
        </Card>
        <Card className={pendingEarningsAmount > 0 ? "border-yellow-200" : ""}>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-500">À recevoir</p>
              <div className="w-8 h-8 bg-yellow-50 rounded-lg flex items-center justify-center">
                <Clock className="w-4 h-4 text-yellow-600" />
              </div>
            </div>
            <p className="text-xl font-extrabold text-gray-900">
              {formatCurrency(pendingEarningsAmount)}
            </p>
            <p className="text-xs text-gray-400 mt-1">en attente de virement</p>
          </CardContent>
        </Card>
      </div>

      {/* Urgent: missions to accept */}
      {urgentDeliveries.length > 0 && (
        <Card className="border-yellow-200 bg-yellow-50/40">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-yellow-700 text-base">
              <AlertTriangle className="w-4 h-4" />
              Nouvelles missions à accepter ({urgentDeliveries.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {urgentDeliveries.map((d) => (
              <Link
                key={d.id}
                href={`/dashboard/deliveries/${d.id}`}
                className="flex items-center justify-between p-3 bg-white rounded-lg border border-yellow-100 hover:border-yellow-300 transition-colors group"
              >
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{d.order.orderNumber}</p>
                  <p className="text-xs text-gray-500">Pour {d.order.buyer.name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs bg-yellow-100 text-yellow-700 font-bold px-2 py-0.5 rounded-full">
                    À accepter
                  </span>
                  <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-yellow-600 transition-colors" />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Active deliveries */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Truck className="w-4 h-4 text-blue-600" />
            Missions en cours
          </CardTitle>
          <Link href="/dashboard/deliveries" className="text-sm text-green-600 hover:text-green-700 font-medium">
            Voir toutes →
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {todayDeliveries.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">
              Aucune mission active pour le moment
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {todayDeliveries.map((d) => (
                <Link
                  key={d.id}
                  href={`/dashboard/deliveries/${d.id}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${STATUS_COLOR[d.status] ?? "bg-gray-50 text-gray-600 border-gray-200"}`}>
                      {STATUS_LABEL[d.status] ?? d.status}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{d.order.orderNumber}</p>
                      <p className="text-xs text-gray-500">
                        {d.order.buyer.name}
                        {d.deliveryAddress ? ` · ${d.deliveryAddress}` : ""}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-green-600 transition-colors" />
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Main dashboard ────────────────────────────────────────────────────────────

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session) return null;

  // Transporteur gets a dedicated dashboard
  if (session.user.role === "TRANSPORTER") {
    return <TransporterDashboard userId={session.user.id} />;
  }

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
