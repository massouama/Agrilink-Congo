import { prisma } from "@/lib/prisma";
import { PaymentStatus } from "@prisma/client";
import { StatusBadge } from "@/components/status/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import { CreditCard } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { auth } from "@/lib/auth";

export const metadata: Metadata = { title: "Paiements" };

const PAYMENT_STATUSES: { value: PaymentStatus; label: string }[] = [
  { value: "INITIATED", label: "Initié" },
  { value: "PENDING", label: "En attente" },
  { value: "AUTHORIZED", label: "Autorisé" },
  { value: "PAID", label: "Payé" },
  { value: "FAILED", label: "Échoué" },
  { value: "CANCELLED", label: "Annulé" },
  { value: "REFUNDED", label: "Remboursé" },
  { value: "PARTIALLY_REFUNDED", label: "Part. remboursé" },
];

interface SearchParams {
  status?: string;
  search?: string;
  page?: string;
}

async function PaymentListContent({ searchParams }: { searchParams: SearchParams }) {
  const session = await auth();
  if (!session) return null;

  const status = searchParams.status as PaymentStatus | undefined;
  const search = searchParams.search;
  const page = parseInt(searchParams.page ?? "1");
  const limit = 20;

  const roleFilter =
    session.user.role === "ADMIN"
      ? {}
      : session.user.role === "BUYER"
      ? { payerId: session.user.id }
      : session.user.role === "PRODUCER"
      ? { invoice: { producerId: session.user.id } }
      : { id: "NONE" };

  const where = {
    ...roleFilter,
    ...(status && { status }),
    ...(search && {
      OR: [
        { invoice: { invoiceNumber: { contains: search, mode: "insensitive" as const } } },
        { payer: { name: { contains: search, mode: "insensitive" as const } } },
        { transactionReference: { contains: search, mode: "insensitive" as const } },
      ],
    }),
  };

  const [payments, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      include: {
        payer: { select: { id: true, name: true, email: true } },
        invoice: { select: { id: true, invoiceNumber: true } },
        order: { select: { orderNumber: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.payment.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  if (payments.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <CreditCard className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">Aucun paiement ne correspond à vos critères</p>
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
                <th className="text-left px-4 py-3 font-medium text-gray-600">Facture</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Commande</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Payeur</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Montant</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Méthode</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Référence</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Statut</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {payments.map((payment) => (
                <tr key={payment.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    {payment.invoice ? (
                      <Link
                        href={`/dashboard/invoices/${payment.invoice.id}`}
                        className="text-green-600 hover:text-green-700 font-mono text-xs hover:underline"
                      >
                        {payment.invoice.invoiceNumber}
                      </Link>
                    ) : (
                      <span className="text-gray-400 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">
                    {payment.order?.orderNumber ?? <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-gray-900 font-medium">{payment.payer.name}</p>
                    <p className="text-gray-400 text-xs">{payment.payer.email}</p>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900 whitespace-nowrap">
                    {formatCurrency(Number(payment.amount), payment.currency)}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{payment.paymentMethod}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">
                    {payment.transactionReference ?? <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={payment.status} type="payment" />
                  </td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                    {payment.paidAt ? formatDate(payment.paidAt) : formatDate(payment.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              {total} paiement{total > 1 ? "s" : ""} au total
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

export default async function PaymentsPage(props: { searchParams: Promise<SearchParams> }) {
  const searchParams = await props.searchParams;
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-purple-50 flex items-center justify-center">
          <CreditCard className="w-5 h-5 text-purple-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Paiements</h1>
          <p className="text-sm text-gray-500">Historique de tous les paiements</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <form method="GET" className="flex flex-wrap gap-3">
          <input
            type="text"
            name="search"
            defaultValue={searchParams.search}
            placeholder="Facture, payeur, référence..."
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <select
            name="status"
            defaultValue={searchParams.status ?? ""}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            <option value="">Tous les statuts</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="clay-btn px-4 py-2 rounded-lg text-sm font-medium"
          >
            Filtrer
          </button>
          {(searchParams.search || searchParams.status) && (
            <a
              href="/dashboard/payments"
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
              Chargement des paiements...
            </CardContent>
          </Card>
        }
      >
        <PaymentListContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
