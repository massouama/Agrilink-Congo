import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canViewInvoice } from "@/lib/permissions";
import { notFound, redirect } from "next/navigation";
import { StatusBadge } from "@/components/status/status-badge";
import { StatusTimeline } from "@/components/status/status-timeline";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EntityType } from "@prisma/client";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import {
  Download,
  ArrowLeft,
  FileText,
  User,
  Package,
  CreditCard,
  Clock,
  AlertTriangle,
} from "lucide-react";
import Link from "next/link";
import { InvoiceStatusActions } from "@/components/invoices/invoice-status-actions";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Détail facture" };

export default async function InvoiceDetailPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/auth/login");

  const [invoice, statusHistory] = await Promise.all([
    prisma.invoice.findUnique({
      where: { id: params.id },
      include: {
        buyer: true,
        producer: true,
        order: {
          include: {
            items: {
              include: {
                product: { select: { id: true, name: true, unit: true } },
              },
            },
          },
        },
        payments: {
          orderBy: { createdAt: "desc" },
          include: {
            payer: { select: { id: true, name: true } },
          },
        },
      },
    }),
    prisma.statusHistory.findMany({
      where: { entityType: EntityType.INVOICE, entityId: params.id },
      include: {
        changedBy: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  if (!invoice) notFound();
  if (!canViewInvoice(session, invoice)) notFound();

  const isOverdue =
    invoice.status === "OVERDUE" ||
    (invoice.status === "PENDING_PAYMENT" && new Date(invoice.dueAt) < new Date());
  const remaining = Number(invoice.totalAmount) - Number(invoice.paidAmount);
  const paidPercent =
    Number(invoice.totalAmount) > 0
      ? Math.round((Number(invoice.paidAmount) / Number(invoice.totalAmount)) * 100)
      : 0;

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Back + header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <Link
          href="/dashboard/invoices"
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour aux factures
        </Link>

        <div className="sm:ml-auto flex items-center gap-3">
          <a
            href={`/api/invoices/${invoice.id}/pdf`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            Télécharger PDF
          </a>
        </div>
      </div>

      {/* Invoice header card */}
      <Card className={isOverdue ? "border-red-200" : ""}>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900 font-mono">
                    {invoice.invoiceNumber}
                  </h1>
                  <p className="text-sm text-gray-500">
                    Commande: {invoice.order.orderNumber}
                  </p>
                </div>
              </div>

              {isOverdue && (
                <div className="flex items-center gap-2 text-red-600 text-sm mt-2">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="font-medium">Paiement en retard</span>
                </div>
              )}
            </div>

            <div className="text-right">
              <div className="mb-2">
                <StatusBadge status={invoice.status} type="invoice" />
              </div>
              <div className="text-2xl font-bold text-gray-900">
                {formatCurrency(invoice.totalAmount, invoice.currency)}
              </div>
              <div className="text-xs text-gray-400 mt-1">
                Émise le {formatDate(invoice.issuedAt)} · Échéance {formatDate(invoice.dueAt)}
              </div>
            </div>
          </div>

          {/* Payment progress */}
          {Number(invoice.totalAmount) > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-50">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-gray-500">Progression du paiement</span>
                <span className="font-medium text-gray-700">{paidPercent}%</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    paidPercent === 100 ? "bg-green-500" : "bg-yellow-400"
                  }`}
                  style={{ width: `${paidPercent}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>Payé: {formatCurrency(invoice.paidAmount, invoice.currency)}</span>
                {remaining > 0 && (
                  <span>Reste: {formatCurrency(remaining, invoice.currency)}</span>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Parties + Items */}
        <div className="lg:col-span-2 space-y-6">
          {/* Parties */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-4 h-4 text-gray-500" />
                Parties
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500 font-semibold uppercase mb-2">
                    Vendeur / Producteur
                  </p>
                  <p className="font-semibold text-gray-900">{invoice.producer.name}</p>
                  <p className="text-sm text-gray-500">{invoice.producer.email}</p>
                  {invoice.producer.phone && (
                    <p className="text-sm text-gray-500">{invoice.producer.phone}</p>
                  )}
                  {invoice.producer.address && (
                    <p className="text-sm text-gray-400 mt-1">{invoice.producer.address}</p>
                  )}
                  {invoice.producer.city && (
                    <p className="text-sm text-gray-400">
                      {invoice.producer.city}, {invoice.producer.country}
                    </p>
                  )}
                </div>
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-xs text-blue-500 font-semibold uppercase mb-2">
                    Acheteur / Client
                  </p>
                  <p className="font-semibold text-gray-900">{invoice.buyer.name}</p>
                  <p className="text-sm text-gray-500">{invoice.buyer.email}</p>
                  {invoice.buyer.phone && (
                    <p className="text-sm text-gray-500">{invoice.buyer.phone}</p>
                  )}
                  {invoice.buyer.address && (
                    <p className="text-sm text-gray-400 mt-1">{invoice.buyer.address}</p>
                  )}
                  {invoice.buyer.city && (
                    <p className="text-sm text-gray-400">
                      {invoice.buyer.city}, {invoice.buyer.country}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Order items */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-4 h-4 text-gray-500" />
                Détail de la commande
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                        Produit
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">
                        Qté
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">
                        Prix unit.
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {invoice.order.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">{item.product.name}</div>
                          <div className="text-xs text-gray-400">Unité: {item.product.unit}</div>
                        </td>
                        <td className="px-4 py-3 text-center text-gray-700">{item.quantity}</td>
                        <td className="px-4 py-3 text-right text-gray-700">
                          {formatCurrency(item.unitPrice, invoice.currency)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-gray-900">
                          {formatCurrency(item.total, invoice.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="p-4 border-t border-gray-100">
                <div className="max-w-xs ml-auto space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Sous-total HT</span>
                    <span className="font-medium">
                      {formatCurrency(invoice.subtotalAmount, invoice.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Frais de livraison</span>
                    <span className="font-medium">
                      {formatCurrency(invoice.deliveryAmount, invoice.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Commission plateforme (5%)</span>
                    <span className="font-medium">
                      {formatCurrency(invoice.platformCommissionAmount, invoice.currency)}
                    </span>
                  </div>
                  {Number(invoice.taxAmount) > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">TVA</span>
                      <span className="font-medium">
                        {formatCurrency(invoice.taxAmount, invoice.currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold pt-2 border-t border-gray-100">
                    <span>Total</span>
                    <span className="text-green-700">
                      {formatCurrency(invoice.totalAmount, invoice.currency)}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payments history */}
          {invoice.payments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-gray-500" />
                  Paiements enregistrés
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-gray-50">
                  {invoice.payments.map((payment) => (
                    <div key={payment.id} className="px-4 py-3 flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900 text-sm">
                          {payment.paymentMethod ?? "Paiement"}
                        </div>
                        <div className="text-xs text-gray-400">
                          {payment.payer.name} · {formatDateTime(payment.createdAt)}
                        </div>
                        {payment.transactionReference && (
                          <div className="text-xs text-gray-400 font-mono">
                            Réf: {payment.transactionReference}
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-green-700">
                          +{formatCurrency(payment.amount, invoice.currency)}
                        </div>
                        <StatusBadge status={payment.status} type="payment" />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right column: Actions + Timeline */}
        <div className="space-y-6">
          {/* Status actions */}
          <InvoiceStatusActions
            invoiceId={invoice.id}
            currentStatus={invoice.status}
            sessionUserId={session.user.id}
            sessionUserRole={session.user.role}
            buyerId={invoice.buyerId}
            producerId={invoice.producerId}
            remainingAmount={remaining}
            currency={invoice.currency}
          />

          {/* Notes */}
          {invoice.notes && (
            <Card>
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Notes</p>
                <p className="text-sm text-gray-700">{invoice.notes}</p>
              </CardContent>
            </Card>
          )}

          {/* Status Timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-500" />
                Historique des statuts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <StatusTimeline
                history={statusHistory as any}
                type="invoice"
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
