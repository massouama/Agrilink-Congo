import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDate } from "@/lib/utils";
import { CheckoutPaymentForm } from "./checkout-payment-form";
import {
  CheckCircle,
  Clock,
  Package,
  Truck,
  MapPin,
  User,
  FileText,
  ArrowLeft,
  CreditCard,
} from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Confirmation de commande" };

interface PageProps {
  params: { orderId: string };
}

export default async function CheckoutPage({ params }: PageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/auth/login");

  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: {
      buyer: { select: { id: true, name: true, email: true } },
      producer: { select: { id: true, name: true, city: true } },
      items: {
        include: { product: { select: { name: true, unit: true } } },
      },
      invoice: {
        include: {
          payments: {
            select: {
              id: true,
              amount: true,
              status: true,
              paidAt: true,
              paymentMethod: true,
              transactionReference: true,
            },
            orderBy: { paidAt: "asc" },
          },
        },
      },
    },
  });

  if (!order) notFound();

  // Only buyer or admin can view
  if (session.user.role !== "ADMIN" && order.buyerId !== session.user.id) {
    redirect("/dashboard/orders");
  }

  // Parse delivery info from notes if present
  let deliveryInfo: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    address?: string;
    city?: string;
  } | null = null;
  let billingInfo: {
    firstName?: string;
    lastName?: string;
    address?: string;
    city?: string;
    sameAsDelivery?: boolean;
  } | null = null;

  if (order.notes) {
    try {
      const parsed = JSON.parse(order.notes) as {
        delivery?: typeof deliveryInfo;
        billing?: typeof billingInfo;
      };
      deliveryInfo = parsed.delivery ?? null;
      billingInfo = parsed.billing ?? null;
    } catch {
      // notes is plain text, not JSON
    }
  }

  const subtotal = Number(order.subtotal);
  const commission = Number(order.commission);
  const deliveryFee = Number(order.deliveryFee);
  const totalAmount = Number(order.totalAmount);

  const invoice = order.invoice;
  const paidAmount = invoice ? Number(invoice.paidAmount) : 0;
  const remaining = invoice ? Number(invoice.totalAmount) - paidAmount : totalAmount;
  const isFullyPaid = invoice?.status === "PAID";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back */}
      <Link
        href="/dashboard/orders"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Mes commandes
      </Link>

      {/* Status banner */}
      <div
        className={`flex items-center gap-4 p-5 rounded-xl border ${
          isFullyPaid
            ? "bg-green-50 border-green-200"
            : invoice
            ? "bg-amber-50 border-amber-200"
            : "bg-blue-50 border-blue-200"
        }`}
      >
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
            isFullyPaid
              ? "bg-green-100"
              : invoice
              ? "bg-amber-100"
              : "bg-blue-100"
          }`}
        >
          {isFullyPaid ? (
            <CheckCircle className="w-5 h-5 text-green-600" />
          ) : invoice ? (
            <FileText className="w-5 h-5 text-amber-600" />
          ) : (
            <Clock className="w-5 h-5 text-blue-600" />
          )}
        </div>
        <div>
          <p
            className={`font-bold ${
              isFullyPaid ? "text-green-800" : invoice ? "text-amber-800" : "text-blue-800"
            }`}
          >
            {isFullyPaid
              ? "Commande payée intégralement"
              : invoice
              ? "Facture émise — en attente de paiement"
              : "Commande confirmée — en attente de facture"}
          </p>
          <p
            className={`text-sm mt-0.5 ${
              isFullyPaid ? "text-green-700" : invoice ? "text-amber-700" : "text-blue-700"
            }`}
          >
            {isFullyPaid
              ? "Merci pour votre paiement. Votre commande est en cours de traitement."
              : invoice
              ? `Reste à payer : ${formatCurrency(remaining)}`
              : "Le producteur prépare votre facture. Vous serez notifié dès qu'elle est disponible."}
          </p>
        </div>
      </div>

      {/* Order details */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Package className="w-5 h-5 text-green-600" />
            <h2 className="font-bold text-gray-900">Commande {order.orderNumber}</h2>
          </div>
          <span className="text-xs text-gray-400">{formatDate(order.createdAt.toISOString())}</span>
        </div>

        {/* Producer */}
        <div className="px-6 py-3 border-b border-gray-50 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
            <User className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <p className="text-xs text-gray-400">Producteur</p>
            <p className="text-sm font-semibold text-gray-900">{order.producer.name}</p>
          </div>
          {order.producer.city && (
            <div className="flex items-center gap-1 text-xs text-gray-400 ml-auto">
              <MapPin className="w-3 h-3" />
              {order.producer.city}
            </div>
          )}
        </div>

        {/* Items */}
        <div className="divide-y divide-gray-50">
          {order.items.map((item) => (
            <div key={item.id} className="px-6 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-gray-900">{item.product.name}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {item.quantity} {item.product.unit} × {formatCurrency(Number(item.unitPrice))}
                </p>
              </div>
              <p className="text-sm font-bold text-gray-900 flex-shrink-0">
                {formatCurrency(Number(item.total))}
              </p>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 space-y-1.5">
          <div className="flex justify-between text-sm text-gray-500">
            <span>Sous-total</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          {commission > 0 && (
            <div className="flex justify-between text-sm text-gray-500">
              <span>Commission plateforme (5%)</span>
              <span>{formatCurrency(commission)}</span>
            </div>
          )}
          {deliveryFee > 0 && (
            <div className="flex justify-between text-sm text-gray-500">
              <span>Frais de livraison</span>
              <span>{formatCurrency(deliveryFee)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-200">
            <span>Total</span>
            <span className="text-green-700">{formatCurrency(totalAmount)}</span>
          </div>
          {invoice && paidAmount > 0 && (
            <>
              <div className="flex justify-between text-sm text-green-600">
                <span>Déjà payé</span>
                <span>- {formatCurrency(paidAmount)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-amber-600">
                <span>Reste à payer</span>
                <span>{formatCurrency(remaining)}</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Delivery address */}
      {deliveryInfo && (
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center gap-2.5 mb-4">
            <Truck className="w-5 h-5 text-blue-500" />
            <h3 className="font-semibold text-gray-900">Adresse de livraison</h3>
          </div>
          <p className="text-sm font-medium text-gray-900">
            {deliveryInfo.firstName} {deliveryInfo.lastName}
          </p>
          <p className="text-sm text-gray-500 mt-0.5">{deliveryInfo.address}, {deliveryInfo.city}</p>
          {deliveryInfo.phone && (
            <p className="text-sm text-gray-500">{deliveryInfo.phone}</p>
          )}

          {billingInfo && !billingInfo.sameAsDelivery && (
            <div className="mt-4 pt-4 border-t border-gray-50">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-4 h-4 text-gray-400" />
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  Adresse de facturation
                </p>
              </div>
              <p className="text-sm font-medium text-gray-900">
                {billingInfo.firstName} {billingInfo.lastName}
              </p>
              <p className="text-sm text-gray-500 mt-0.5">
                {billingInfo.address}, {billingInfo.city}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Invoice & Payment section */}
      {invoice && !isFullyPaid && (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-50 flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-amber-500" />
            <h3 className="font-bold text-gray-900">Facture {invoice.invoiceNumber}</h3>
            <span className="ml-auto text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold">
              {invoice.status === "PARTIALLY_PAID" ? "Partiellement payée" : "En attente"}
            </span>
          </div>

          {/* Payment history — shown only when at least one payment exists */}
          {invoice.payments.length > 0 && (
            <div className="px-6 py-4 border-b border-gray-50">
              <div className="flex items-center gap-2 mb-3">
                <CreditCard className="w-4 h-4 text-gray-400" />
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Paiements effectués
                </p>
              </div>
              <div className="space-y-2">
                {invoice.payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 py-2 border-b border-gray-50 last:border-0"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-green-50 flex items-center justify-center flex-shrink-0">
                        <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {formatCurrency(Number(p.amount))} {invoice.currency}
                        </p>
                        <p className="text-xs text-gray-400">
                          {p.paymentMethod}
                          {p.transactionReference ? ` · ${p.transactionReference}` : ""}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 flex-shrink-0">
                      {p.paidAt ? formatDate(p.paidAt.toISOString()) : "—"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-6">
            <CheckoutPaymentForm
              invoiceId={invoice.id}
              invoiceNumber={invoice.invoiceNumber}
              totalAmount={Number(invoice.totalAmount)}
              paidAmount={paidAmount}
              remaining={remaining}
              currency={invoice.currency}
              orderNumber={order.orderNumber}
            />
          </div>
        </div>
      )}

      {/* Already paid */}
      {isFullyPaid && invoice && (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-50 flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
            <div>
              <p className="font-bold text-green-800">Paiement complet</p>
              <p className="text-sm text-green-600 mt-0.5">
                Facture {invoice.invoiceNumber} · {formatCurrency(Number(invoice.totalAmount))} payé intégralement.
              </p>
            </div>
          </div>
          {invoice.payments.length > 0 && (
            <div className="px-6 py-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                Historique des paiements
              </p>
              <div className="space-y-2">
                {invoice.payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 py-2 border-b border-gray-50 last:border-0"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-green-50 flex items-center justify-center flex-shrink-0">
                        <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {formatCurrency(Number(p.amount))} {invoice.currency}
                        </p>
                        <p className="text-xs text-gray-400">
                          {p.paymentMethod}
                          {p.transactionReference ? ` · ${p.transactionReference}` : ""}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 flex-shrink-0">
                      {p.paidAt ? formatDate(p.paidAt.toISOString()) : "—"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* No invoice yet */}
      {!invoice && (
        <div className="bg-white rounded-xl border border-gray-100 p-5 text-center">
          <Clock className="w-8 h-8 text-blue-400 mx-auto mb-3" />
          <p className="font-semibold text-gray-700">Facture en cours de préparation</p>
          <p className="text-sm text-gray-500 mt-1">
            Le producteur va émettre une facture. Revenez ici pour effectuer votre paiement.
          </p>
          <Link
            href="/dashboard/orders"
            className="inline-flex items-center gap-1.5 mt-4 text-sm text-green-600 hover:underline font-medium"
          >
            Suivre mes commandes <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
          </Link>
        </div>
      )}
    </div>
  );
}
