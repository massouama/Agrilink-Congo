import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildDeliveryFilters } from "@/lib/permissions";
import { DeliveryStatus } from "@prisma/client";
import { StatusBadge } from "@/components/status/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { Truck } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Livraisons" };

const DELIVERY_STATUSES: { value: DeliveryStatus; label: string }[] = [
  { value: "UNASSIGNED", label: "Non assignée" },
  { value: "ASSIGNED", label: "Assignée" },
  { value: "ACCEPTED", label: "Acceptée" },
  { value: "PICKUP_IN_PROGRESS", label: "Collecte en cours" },
  { value: "COLLECTED", label: "Collectée" },
  { value: "ON_ROUTE", label: "En route" },
  { value: "DELIVERED", label: "Livrée" },
  { value: "FAILED", label: "Échouée" },
  { value: "CANCELLED", label: "Annulée" },
];

interface SearchParams {
  status?: string;
  search?: string;
  page?: string;
}

async function DeliveryListContent({ searchParams }: { searchParams: SearchParams }) {
  const session = await getServerSession(authOptions);
  if (!session) return null;

  const roleFilter = buildDeliveryFilters(session);
  const status = searchParams.status as DeliveryStatus | undefined;
  const search = searchParams.search;
  const page = parseInt(searchParams.page ?? "1");
  const limit = 20;

  const where = {
    ...roleFilter,
    ...(status && { status }),
    ...(search && {
      OR: [
        { order: { orderNumber: { contains: search, mode: "insensitive" as const } } },
        { transporter: { name: { contains: search, mode: "insensitive" as const } } },
      ],
    }),
  };

  const [deliveries, total] = await Promise.all([
    prisma.delivery.findMany({
      where,
      include: {
        order: {
          select: {
            orderNumber: true,
            buyer: { select: { name: true } },
            producer: { select: { name: true } },
          },
        },
        transporter: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.delivery.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  if (deliveries.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <Truck className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">Aucune livraison ne correspond à vos critères</p>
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
                <th className="text-left px-4 py-3 font-medium text-gray-600">Acheteur</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Transporteur</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Statut</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Adresse enlèvement</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Adresse livraison</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Date prévue</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Livré le</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {deliveries.map((delivery) => (
                <tr key={delivery.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs font-medium text-gray-900">
                    {delivery.order.orderNumber}
                  </td>
                  <td className="px-4 py-3 text-gray-900">{delivery.order.buyer.name}</td>
                  <td className="px-4 py-3">
                    {delivery.transporter ? (
                      <div>
                        <p className="text-gray-900 font-medium">{delivery.transporter.name}</p>
                        {delivery.transporter.phone && (
                          <p className="text-gray-400 text-xs">{delivery.transporter.phone}</p>
                        )}
                      </div>
                    ) : (
                      <span className="text-gray-400 text-xs italic">Non assigné</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={delivery.status} type="delivery" />
                  </td>
                  <td className="px-4 py-3 text-gray-600 max-w-[160px] truncate">
                    {delivery.pickupAddress ?? <span className="text-gray-400 text-xs">—</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600 max-w-[160px] truncate">
                    {delivery.deliveryAddress ?? <span className="text-gray-400 text-xs">—</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                    {delivery.scheduledAt ? formatDate(delivery.scheduledAt) : <span className="text-gray-400 text-xs">—</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                    {delivery.deliveredAt ? formatDate(delivery.deliveredAt) : <span className="text-gray-400 text-xs">—</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/dashboard/deliveries/${delivery.id}`}
                      className="text-xs font-medium text-green-600 hover:text-green-700 hover:underline"
                    >
                      Gérer →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              {total} livraison{total > 1 ? "s" : ""} au total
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

export default function DeliveriesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
          <Truck className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Livraisons</h1>
          <p className="text-sm text-gray-500">Suivi et gestion des livraisons</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <form method="GET" className="flex flex-wrap gap-3">
          <input
            type="text"
            name="search"
            defaultValue={searchParams.search}
            placeholder="Rechercher une livraison..."
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <select
            name="status"
            defaultValue={searchParams.status ?? ""}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            <option value="">Tous les statuts</option>
            {DELIVERY_STATUSES.map((s) => (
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
              href="/dashboard/deliveries"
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
              Chargement des livraisons...
            </CardContent>
          </Card>
        }
      >
        <DeliveryListContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
