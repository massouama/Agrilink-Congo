import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildOrderFilters } from "@/lib/permissions";
import { OrderStatus } from "@prisma/client";
import { StatusBadge } from "@/components/status/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ShoppingCart, Package } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Commandes" };

const ORDER_STATUSES: { value: OrderStatus; label: string }[] = [
  { value: "DRAFT", label: "Brouillon" },
  { value: "PENDING", label: "En attente" },
  { value: "CONFIRMED", label: "Confirmée" },
  { value: "PROCESSING", label: "En traitement" },
  { value: "READY_FOR_PICKUP", label: "Prête" },
  { value: "ASSIGNED", label: "Assignée" },
  { value: "IN_PICKUP", label: "En collecte" },
  { value: "IN_TRANSIT", label: "En transit" },
  { value: "DELIVERED", label: "Livrée" },
  { value: "CANCELLED", label: "Annulée" },
  { value: "FAILED", label: "Échouée" },
  { value: "DISPUTED", label: "Contestée" },
  { value: "REFUNDED", label: "Remboursée" },
];

interface SearchParams {
  status?: string;
  search?: string;
  page?: string;
}

async function OrderListContent({ searchParams }: { searchParams: SearchParams }) {
  const session = await getServerSession(authOptions);
  if (!session) return null;

  const roleFilter = buildOrderFilters(session);
  const status = searchParams.status as OrderStatus | undefined;
  const search = searchParams.search;
  const page = parseInt(searchParams.page ?? "1");
  const limit = 20;

  const where = {
    ...roleFilter,
    ...(status && { status }),
    ...(search && {
      OR: [
        { orderNumber: { contains: search, mode: "insensitive" as const } },
        { buyer: { name: { contains: search, mode: "insensitive" as const } } },
        { producer: { name: { contains: search, mode: "insensitive" as const } } },
      ],
    }),
  };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        buyer: { select: { id: true, name: true } },
        producer: { select: { id: true, name: true } },
        invoice: { select: { id: true, invoiceNumber: true, status: true } },
        delivery: { select: { id: true, status: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.order.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  if (orders.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <Package className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">Aucune commande ne correspond à vos critères</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">N° Commande</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Client</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Producteur</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Articles</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Montant</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Statut</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Livraison</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Facture</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs font-medium text-gray-900">
                    <Link href={`/dashboard/orders/${order.id}`} className="hover:text-green-700 hover:underline">
                      {order.orderNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-gray-900">{order.buyer.name}</td>
                  <td className="px-4 py-3 text-gray-900">{order.producer.name}</td>
                  <td className="px-4 py-3 text-center text-gray-600">
                    {order._count.items}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900 whitespace-nowrap">
                    {formatCurrency(Number(order.totalAmount), order.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={order.status} type="order" />
                  </td>
                  <td className="px-4 py-3">
                    {order.delivery ? (
                      <StatusBadge status={order.delivery.status} type="delivery" />
                    ) : (
                      <span className="text-gray-400 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {order.invoice ? (
                      <Link
                        href={`/dashboard/invoices/${order.invoice.id}`}
                        className="text-green-600 hover:text-green-700 font-mono text-xs hover:underline"
                      >
                        {order.invoice.invoiceNumber}
                      </Link>
                    ) : (
                      <span className="text-gray-400 text-xs">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              {total} commande{total > 1 ? "s" : ""} au total
            </p>
            <div className="flex gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <a
                  key={p}
                  href={`?${new URLSearchParams({ ...searchParams, page: String(p) }).toString()}`}
                  className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                    p === page
                      ? "bg-green-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {p}
                </a>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function OrdersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-orange-50 flex items-center justify-center">
          <ShoppingCart className="w-5 h-5 text-orange-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Commandes</h1>
          <p className="text-sm text-gray-500">Suivi de toutes les commandes</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <form method="GET" className="flex flex-wrap gap-3">
          <input
            type="text"
            name="search"
            defaultValue={searchParams.search}
            placeholder="Rechercher une commande..."
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <select
            name="status"
            defaultValue={searchParams.status ?? ""}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            <option value="">Tous les statuts</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
          >
            Filtrer
          </button>
          {(searchParams.search || searchParams.status) && (
            <a
              href="/dashboard/orders"
              className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
            >
              Réinitialiser
            </a>
          )}
        </form>
      </div>

      <Suspense
        fallback={
          <Card>
            <CardContent className="p-8 text-center text-gray-400">
              Chargement des commandes...
            </CardContent>
          </Card>
        }
      >
        <OrderListContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
