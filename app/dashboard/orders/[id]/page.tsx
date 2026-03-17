import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canViewOrder } from "@/lib/permissions";
import { ORDER_TRANSITIONS } from "@/lib/status-transitions";
import { OrderStatus } from "@prisma/client";
import { redirect, notFound } from "next/navigation";
import { StatusBadge } from "@/components/status/status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { OrderStatusForm } from "./order-status-form";
import Link from "next/link";
import {
  ShoppingCart,
  Package,
  User,
  Truck,
  FileText,
  Clock,
  ArrowRight,
  MapPin,
  Phone,
  ChevronLeft,
} from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Détail commande" };

const ORDER_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Brouillon",
  PENDING: "En attente",
  CONFIRMED: "Confirmée",
  PROCESSING: "En traitement",
  READY_FOR_PICKUP: "Prête à enlever",
  ASSIGNED: "Assignée",
  IN_PICKUP: "En collecte",
  IN_TRANSIT: "En transit",
  DELIVERED: "Livrée",
  CANCELLED: "Annulée",
  FAILED: "Échouée",
  DISPUTED: "Contestée",
  REFUNDED: "Remboursée",
};

const STATUS_TRANSITIONS: Record<
  string,
  { value: string; label: string; variant: string }[]
> = {
  PENDING: [
    { value: "CONFIRMED", label: "Confirmer", variant: "primary" },
    { value: "CANCELLED", label: "Annuler", variant: "danger" },
  ],
  CONFIRMED: [
    { value: "PROCESSING", label: "Mettre en traitement", variant: "primary" },
    { value: "CANCELLED", label: "Annuler", variant: "danger" },
  ],
  PROCESSING: [
    { value: "READY_FOR_PICKUP", label: "Prête à enlever", variant: "primary" },
    { value: "CANCELLED", label: "Annuler", variant: "danger" },
  ],
  READY_FOR_PICKUP: [
    { value: "ASSIGNED", label: "Assignée", variant: "primary" },
  ],
  IN_TRANSIT: [
    { value: "DELIVERED", label: "Marquer livrée", variant: "primary" },
    { value: "FAILED", label: "Échec livraison", variant: "danger" },
  ],
  DELIVERED: [
    { value: "DISPUTED", label: "Ouvrir un litige", variant: "warning" },
  ],
  FAILED: [
    { value: "PENDING", label: "Réessayer", variant: "primary" },
    { value: "DISPUTED", label: "Ouvrir un litige", variant: "warning" },
  ],
  DISPUTED: [
    { value: "DELIVERED", label: "Résoudre (livré)", variant: "primary" },
    { value: "REFUNDED", label: "Rembourser", variant: "warning" },
    { value: "CANCELLED", label: "Annuler", variant: "danger" },
  ],
};

export default async function OrderDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/auth/login");

  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: {
      buyer: { select: { id: true, name: true, email: true, phone: true, address: true, city: true } },
      producer: { select: { id: true, name: true, email: true, phone: true, city: true } },
      items: {
        include: {
          product: { select: { id: true, name: true, unit: true } },
        },
      },
      invoice: {
        select: {
          id: true,
          invoiceNumber: true,
          status: true,
          totalAmount: true,
          paidAmount: true,
          currency: true,
          dueAt: true,
        },
      },
      delivery: {
        select: {
          id: true,
          status: true,
          transporterId: true,
          transporter: { select: { name: true, phone: true } },
          deliveryAddress: true,
          scheduledAt: true,
          deliveredAt: true,
        },
      },
      payments: {
        select: {
          id: true,
          amount: true,
          currency: true,
          paymentMethod: true,
          transactionReference: true,
          status: true,
          paidAt: true,
          createdAt: true,
          payer: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!order) notFound();
  if (!canViewOrder(session, order)) redirect("/dashboard/orders");

  const role = session.user.role;
  const canManageStatus = role === "ADMIN" || role === "PRODUCER";

  // Build available transitions based on role
  let availableTransitions: { value: string; label: string; variant: string }[] = [];
  if (canManageStatus) {
    const all = STATUS_TRANSITIONS[order.status] ?? [];
    if (role === "PRODUCER") {
      // Producers can only advance, not dispute/refund
      availableTransitions = all.filter((t) =>
        ORDER_TRANSITIONS[order.status as OrderStatus]?.includes(t.value as OrderStatus)
      );
    } else {
      availableTransitions = all;
    }
  } else if (role === "BUYER" && ["DELIVERED", "FAILED"].includes(order.status)) {
    // Buyers can open a dispute
    availableTransitions = [
      { value: "DISPUTED", label: "Ouvrir un litige", variant: "warning" },
    ];
  }

  const deliveryInfo = (() => {
    try {
      const parsed = JSON.parse(order.notes ?? "{}");
      return parsed.delivery ?? null;
    } catch {
      return null;
    }
  })();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back link + Header */}
      <div>
        <Link
          href="/dashboard/orders"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ChevronLeft className="w-4 h-4" /> Retour aux commandes
        </Link>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-orange-50 flex items-center justify-center">
              <ShoppingCart className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900 font-mono">
                {order.orderNumber}
              </h1>
              <p className="text-sm text-gray-500">
                Créée le {formatDate(order.createdAt)}
              </p>
            </div>
          </div>
          <StatusBadge status={order.status} type="order" />
        </div>
      </div>

      {/* Status management */}
      {availableTransitions.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">
            Changer le statut
          </h2>
          <OrderStatusForm
            orderId={order.id}
            currentStatus={order.status}
            role={role}
            availableTransitions={availableTransitions}
          />
        </div>
      )}

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: items + amounts */}
        <div className="lg:col-span-2 space-y-6">
          {/* Items */}
          <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
              <Package className="w-4 h-4 text-gray-400" />
              <h2 className="text-sm font-semibold text-gray-700">
                Articles commandés
              </h2>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-50 bg-gray-50">
                  <th className="text-left px-5 py-2.5 text-xs font-medium text-gray-500">Produit</th>
                  <th className="text-center px-3 py-2.5 text-xs font-medium text-gray-500">Qté</th>
                  <th className="text-right px-5 py-2.5 text-xs font-medium text-gray-500">Prix unit.</th>
                  <th className="text-right px-5 py-2.5 text-xs font-medium text-gray-500">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-5 py-3">
                      <p className="font-medium text-gray-900">{item.product.name}</p>
                    </td>
                    <td className="px-3 py-3 text-center text-gray-600">
                      {item.quantity} {item.product.unit}
                    </td>
                    <td className="px-5 py-3 text-right text-gray-600">
                      {formatCurrency(Number(item.unitPrice), order.currency)}
                    </td>
                    <td className="px-5 py-3 text-right font-medium text-gray-900">
                      {formatCurrency(Number(item.total), order.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-5 py-4 border-t border-gray-50 space-y-1.5">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Sous-total</span>
                <span>{formatCurrency(Number(order.subtotal), order.currency)}</span>
              </div>
              {Number(order.deliveryFee) > 0 && (
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Livraison</span>
                  <span>{formatCurrency(Number(order.deliveryFee), order.currency)}</span>
                </div>
              )}
              {Number(order.commission) > 0 && (
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Commission</span>
                  <span>{formatCurrency(Number(order.commission), order.currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-100">
                <span>Total</span>
                <span>{formatCurrency(Number(order.totalAmount), order.currency)}</span>
              </div>
            </div>
          </div>

          {/* Payment history */}
          {order.payments.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
                <FileText className="w-4 h-4 text-gray-400" />
                <h2 className="text-sm font-semibold text-gray-700">
                  Historique des paiements
                </h2>
              </div>
              <div className="divide-y divide-gray-50">
                {order.payments.map((p) => (
                  <div key={p.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{p.paymentMethod}</p>
                      <p className="text-xs text-gray-400">
                        {p.payer.name} · {p.paidAt ? formatDate(p.paidAt) : formatDate(p.createdAt)}
                        {p.transactionReference && ` · Réf: ${p.transactionReference}`}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-green-700 whitespace-nowrap">
                      {formatCurrency(Number(p.amount), p.currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right column: parties, delivery, invoice */}
        <div className="space-y-4">
          {/* Buyer */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <div className="flex items-center gap-2 mb-3">
              <User className="w-4 h-4 text-gray-400" />
              <h3 className="text-sm font-semibold text-gray-700">Acheteur</h3>
            </div>
            <p className="font-medium text-gray-900 text-sm">{order.buyer.name}</p>
            <p className="text-xs text-gray-500 mt-0.5">{order.buyer.email}</p>
            {order.buyer.phone && (
              <div className="flex items-center gap-1.5 mt-1.5 text-xs text-gray-500">
                <Phone className="w-3 h-3" /> {order.buyer.phone}
              </div>
            )}
            {(deliveryInfo?.address || order.buyer.address) && (
              <div className="flex items-start gap-1.5 mt-1.5 text-xs text-gray-500">
                <MapPin className="w-3 h-3 mt-0.5 flex-shrink-0" />
                <span>
                  {deliveryInfo?.address ?? order.buyer.address}
                  {(deliveryInfo?.city ?? order.buyer.city) && `, ${deliveryInfo?.city ?? order.buyer.city}`}
                </span>
              </div>
            )}
          </div>

          {/* Producer */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <div className="flex items-center gap-2 mb-3">
              <Package className="w-4 h-4 text-gray-400" />
              <h3 className="text-sm font-semibold text-gray-700">Producteur</h3>
            </div>
            <p className="font-medium text-gray-900 text-sm">{order.producer.name}</p>
            <p className="text-xs text-gray-500 mt-0.5">{order.producer.email}</p>
            {order.producer.phone && (
              <div className="flex items-center gap-1.5 mt-1.5 text-xs text-gray-500">
                <Phone className="w-3 h-3" /> {order.producer.phone}
              </div>
            )}
          </div>

          {/* Delivery */}
          {order.delivery && (
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <div className="flex items-center gap-2 mb-3">
                <Truck className="w-4 h-4 text-gray-400" />
                <h3 className="text-sm font-semibold text-gray-700">Livraison</h3>
              </div>
              <StatusBadge status={order.delivery.status} type="delivery" />
              {order.delivery.transporter ? (
                <div className="mt-3">
                  <p className="text-xs text-gray-400 uppercase tracking-wide font-medium mb-1">
                    Transporteur
                  </p>
                  <p className="text-sm font-medium text-gray-900">
                    {order.delivery.transporter.name}
                  </p>
                  {order.delivery.transporter.phone && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-0.5">
                      <Phone className="w-3 h-3" /> {order.delivery.transporter.phone}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-amber-600 mt-2">
                  Aucun transporteur assigné
                </p>
              )}
              {order.delivery.deliveredAt && (
                <p className="text-xs text-gray-500 mt-2">
                  Livré le {formatDate(order.delivery.deliveredAt)}
                </p>
              )}
            </div>
          )}

          {/* Invoice */}
          {order.invoice && (
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="w-4 h-4 text-gray-400" />
                <h3 className="text-sm font-semibold text-gray-700">Facture</h3>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Link
                    href={`/dashboard/invoices/${order.invoice.id}`}
                    className="text-sm font-mono text-green-700 hover:underline font-semibold"
                  >
                    {order.invoice.invoiceNumber}
                  </Link>
                  <StatusBadge status={order.invoice.status} type="invoice" />
                </div>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Payé</span>
                  <span>
                    {formatCurrency(Number(order.invoice.paidAmount), order.invoice.currency)}
                    {" / "}
                    {formatCurrency(Number(order.invoice.totalAmount), order.invoice.currency)}
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-1.5 mt-2">
                  <div
                    className="bg-green-500 h-1.5 rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        (Number(order.invoice.paidAmount) / Number(order.invoice.totalAmount)) * 100
                      )}%`,
                    }}
                  />
                </div>
                <div className="flex items-center gap-1.5 mt-2">
                  <Link
                    href={`/dashboard/checkout/${order.invoice.id}`}
                    className="inline-flex items-center gap-1.5 text-xs text-green-600 hover:text-green-700 font-medium"
                  >
                    Payer <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Status timeline */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-gray-400" />
              <h3 className="text-sm font-semibold text-gray-700">Statut actuel</h3>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={order.status} type="order" />
              <span className="text-sm text-gray-600">
                {ORDER_STATUS_LABELS[order.status] ?? order.status}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
