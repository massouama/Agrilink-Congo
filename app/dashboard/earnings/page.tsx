import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PayoutStatus } from "@prisma/client";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Wallet, Clock, CheckCircle, AlertTriangle, ArrowRight } from "lucide-react";
import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mes gains" };

const PAYOUT_STATUS_LABELS: Record<PayoutStatus, string> = {
  PENDING: "En attente",
  PROCESSING: "En cours de virement",
  PAID: "Versé",
  FAILED: "Échoué",
};

const PAYOUT_STATUS_COLORS: Record<PayoutStatus, string> = {
  PENDING: "bg-yellow-50 text-yellow-700 border-yellow-200",
  PROCESSING: "bg-blue-50 text-blue-700 border-blue-200",
  PAID: "bg-green-50 text-green-700 border-green-200",
  FAILED: "bg-red-50 text-red-700 border-red-200",
};

export default async function EarningsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/auth/login");

  // Only transporters and admins can access this page
  if (session.user.role !== "TRANSPORTER" && session.user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const transporterFilter =
    session.user.role === "TRANSPORTER" ? { transporterId: session.user.id } : {};

  const db = prisma as any;
  let payouts: any[] = [];
  let totalSum = 0;

  if (db.transporterPayout) {
    const [p, summary] = await Promise.all([
      db.transporterPayout.findMany({
        where: transporterFilter,
        include: {
          transporter: { select: { name: true } },
          delivery: {
            select: {
              deliveredAt: true,
              order: { select: { orderNumber: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      db.transporterPayout.aggregate({
        where: transporterFilter,
        _sum: { amount: true },
      }),
    ]);
    payouts = p;
    totalSum = Number(summary._sum.amount ?? 0);
  }

  const pendingSum = payouts
    .filter((p) => p.status === PayoutStatus.PENDING || p.status === PayoutStatus.PROCESSING)
    .reduce((acc, p) => acc + Number(p.amount), 0);

  const paidSum = payouts
    .filter((p) => p.status === PayoutStatus.PAID)
    .reduce((acc, p) => acc + Number(p.amount), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center">
          <Wallet className="w-5 h-5 text-green-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Mes gains</h1>
          <p className="text-sm text-gray-500">Suivi de vos rémunérations de livraison</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-500">Total gagné</p>
              <div className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center">
                <Wallet className="w-4 h-4 text-green-600" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-gray-900">{formatCurrency(totalSum)}</p>
            <p className="text-xs text-gray-400 mt-1">depuis le début</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-500">En attente</p>
              <div className="w-8 h-8 bg-yellow-50 rounded-lg flex items-center justify-center">
                <Clock className="w-4 h-4 text-yellow-600" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-gray-900">{formatCurrency(pendingSum)}</p>
            <p className="text-xs text-gray-400 mt-1">à recevoir</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-500">Versé</p>
              <div className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-4 h-4 text-green-600" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-gray-900">{formatCurrency(paidSum)}</p>
            <p className="text-xs text-gray-400 mt-1">déjà reçu</p>
          </CardContent>
        </Card>
      </div>

      {/* Info box */}
      <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-100 rounded-lg">
        <AlertTriangle className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-700">
          <p className="font-semibold mb-1">Comment fonctionne la rémunération ?</p>
          <p>
            Après chaque livraison confirmée, un virement est automatiquement créé à votre nom
            (80% des frais de livraison). L'équipe Agrilink traite les virements via Mobile Money
            (Airtel Money / Orange Money) dans un délai de 48h ouvrées.
          </p>
        </div>
      </div>

      {/* Payouts table */}
      {payouts.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Wallet className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">Aucun gain enregistré pour le moment</p>
            <p className="text-xs text-gray-400 mt-1">Vos gains apparaîtront ici après chaque livraison complétée</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Commande</th>
                    {session.user.role === "ADMIN" && (
                      <th className="text-left px-4 py-3 font-medium text-gray-600">Transporteur</th>
                    )}
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Livré le</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Montant</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Statut</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Méthode</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Référence</th>
                    {session.user.role === "ADMIN" && (
                      <th className="px-4 py-3"></th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {payouts.map((payout) => (
                    <tr key={payout.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-medium text-gray-900">
                        {payout.delivery.order.orderNumber}
                      </td>
                      {session.user.role === "ADMIN" && (
                        <td className="px-4 py-3 text-gray-700">{payout.transporter.name}</td>
                      )}
                      <td className="px-4 py-3 text-gray-600">
                        {payout.delivery.deliveredAt
                          ? formatDate(payout.delivery.deliveredAt)
                          : <span className="text-gray-400">—</span>}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-900">
                        {formatCurrency(Number(payout.amount), payout.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${PAYOUT_STATUS_COLORS[payout.status]}`}>
                          {PAYOUT_STATUS_LABELS[payout.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {payout.paymentMethod ?? <span className="text-gray-400">—</span>}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">
                        {payout.reference ?? <span className="text-gray-400">—</span>}
                      </td>
                      {session.user.role === "ADMIN" && (
                        <td className="px-4 py-3">
                          {payout.status !== PayoutStatus.PAID && (
                            <Link
                              href={`/dashboard/earnings/${payout.id}`}
                              className="text-xs text-green-600 hover:text-green-700 flex items-center gap-1"
                            >
                              Traiter <ArrowRight className="w-3 h-3" />
                            </Link>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
