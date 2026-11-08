"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Truck,
  MapPin,
  Package,
  User,
  Phone,
  Mail,
  ArrowLeft,
  CheckCircle,
  Loader2,
  AlertTriangle,
  Clock,
  Navigation,
  ChevronRight,
} from "lucide-react";
import { StatusBadge } from "@/components/status/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatDateTime, formatCurrency } from "@/lib/utils";
import Link from "next/link";

// ─── Status config ─────────────────────────────────────────────────────────

const STATUS_STEPS = [
  { key: "ASSIGNED", label: "Mission assignée", icon: "📋" },
  { key: "ACCEPTED", label: "Mission acceptée", icon: "✅" },
  { key: "PICKUP_IN_PROGRESS", label: "Collecte en cours", icon: "🚗" },
  { key: "COLLECTED", label: "Marchandise collectée", icon: "📦" },
  { key: "ON_ROUTE", label: "En route", icon: "🛣️" },
  { key: "DELIVERED", label: "Livré", icon: "🎉" },
];

const TRANSPORTER_NEXT_ACTIONS: Record<
  string,
  { next: string; label: string; color: string }
> = {
  ASSIGNED: {
    next: "ACCEPTED",
    label: "Accepter la mission",
    color: "bg-blue-600 hover:bg-blue-700",
  },
  ACCEPTED: {
    next: "PICKUP_IN_PROGRESS",
    label: "Démarrer la collecte",
    color: "bg-orange-500 hover:bg-orange-600",
  },
  PICKUP_IN_PROGRESS: {
    next: "COLLECTED",
    label: "Confirmer la collecte",
    color: "bg-purple-600 hover:bg-purple-700",
  },
  COLLECTED: {
    next: "ON_ROUTE",
    label: "Démarrer la livraison",
    color: "bg-indigo-600 hover:bg-indigo-700",
  },
  ON_ROUTE: {
    next: "DELIVERED",
    label: "Confirmer la livraison",
    color: "bg-green-600 hover:bg-green-700",
  },
};

type DeliveryData = {
  id: string;
  status: string;
  pickupAddress: string | null;
  deliveryAddress: string | null;
  scheduledAt: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
  notes: string | null;
  transporterId: string | null;
  transporter: { id: string; name: string; email: string; phone: string | null } | null;
  order: {
    orderNumber: string;
    totalAmount: string;
    currency: string;
    buyer: { id: string; name: string; email: string; phone: string | null };
    producer: { id: string; name: string; email: string; phone: string | null };
    items: {
      id: string;
      quantity: number;
      unitPrice: string;
      total: string;
      product: { name: string; unit: string };
    }[];
  };
};

// ─── Component ─────────────────────────────────────────────────────────────

export default function DeliveryDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const id = params.id as string;

  const [delivery, setDelivery] = useState<DeliveryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Admin: transporter assignment
  const [transporters, setTransporters] = useState<{ id: string; name: string; phone: string | null }[]>([]);
  const [selectedTransporterId, setSelectedTransporterId] = useState("");
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignSuccess, setAssignSuccess] = useState<string | null>(null);

  const isTransporter = session?.user?.role === "TRANSPORTER";
  const isAdmin = session?.user?.role === "ADMIN";
  const isMyDelivery = delivery?.transporterId === session?.user?.id;
  const canAct = isAdmin || (isTransporter && isMyDelivery);

  useEffect(() => {
    fetch(`/api/deliveries/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else {
          setDelivery(data.delivery);
          setSelectedTransporterId(data.delivery?.transporterId ?? "");
        }
      })
      .catch(() => setError("Impossible de charger la livraison"))
      .finally(() => setLoading(false));
  }, [id]);

  // Load transporters for admin
  useEffect(() => {
    if (session?.user?.role !== "ADMIN") return;
    fetch("/api/users?role=TRANSPORTER&status=ACTIVE&limit=100")
      .then((r) => r.json())
      .then((data) => setTransporters(data.users ?? []))
      .catch(() => {});
  }, [session?.user?.role]);

  async function assignTransporter() {
    if (!delivery) return;
    setAssignLoading(true);
    setActionError(null);
    setAssignSuccess(null);
    try {
      const res = await fetch(`/api/deliveries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transporterId: selectedTransporterId || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      setDelivery((prev) => prev ? { ...prev, status: data.delivery.status, transporterId: selectedTransporterId || null } : prev);
      setAssignSuccess(selectedTransporterId ? "Transporteur assigné." : "Transporteur retiré.");
      setTimeout(() => setAssignSuccess(null), 4000);
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setAssignLoading(false);
    }
  }

  async function updateStatus(newStatus: string) {
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/deliveries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error ?? "Erreur lors de la mise à jour");
        return;
      }
      setDelivery((prev) => prev ? { ...prev, status: data.delivery.status, deliveredAt: data.delivery.deliveredAt, pickedUpAt: data.delivery.pickedUpAt } : prev);
    } catch {
      setActionError("Erreur réseau. Réessayez.");
    } finally {
      setActionLoading(false);
    }
  }

  async function markFailed() {
    if (!confirm("Confirmer l'échec de cette livraison ?")) return;
    await updateStatus("FAILED");
  }

  // ─── Loading / error states ─────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 text-green-600 animate-spin" />
      </div>
    );
  }

  if (error || !delivery) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <AlertTriangle className="w-10 h-10 text-red-400 mb-3" />
        <p className="text-gray-700 font-semibold">{error ?? "Livraison introuvable"}</p>
        <Link href="/dashboard/deliveries" className="mt-4 text-sm text-green-600 hover:underline">
          ← Retour aux livraisons
        </Link>
      </div>
    );
  }

  const nextAction = TRANSPORTER_NEXT_ACTIONS[delivery.status];
  const currentStepIndex = STATUS_STEPS.findIndex((s) => s.key === delivery.status);
  const isTerminal = ["DELIVERED", "FAILED", "CANCELLED"].includes(delivery.status);

  // ─── Render ─────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Back */}
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard/deliveries"
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-green-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Retour aux livraisons
        </Link>
        <StatusBadge status={delivery.status} type="delivery" />
      </div>

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
          <Truck className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">
            Livraison — {delivery.order.orderNumber}
          </h1>
          <p className="text-sm text-gray-500">
            {delivery.scheduledAt
              ? `Prévue le ${formatDate(delivery.scheduledAt)}`
              : "Date non planifiée"}
          </p>
        </div>
      </div>

      {/* ─── ADMIN: ASSIGN TRANSPORTER ─────────────────────────────────── */}
      {isAdmin && (
        <Card className="border-green-200 bg-green-50/40">
          <CardContent className="p-5">
            <p className="text-xs font-bold text-green-700 uppercase tracking-wide mb-3">
              Assignation du transporteur
            </p>
            {assignSuccess && (
              <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm mb-3">
                <CheckCircle className="w-4 h-4" /> {assignSuccess}
              </div>
            )}
            <div className="flex items-center gap-3 flex-wrap">
              <select
                value={selectedTransporterId}
                onChange={(e) => setSelectedTransporterId(e.target.value)}
                className="flex-1 min-w-[200px] border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
              >
                <option value="">— Aucun transporteur —</option>
                {transporters.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}{t.phone ? ` · ${t.phone}` : ""}
                  </option>
                ))}
              </select>
              <button
                onClick={assignTransporter}
                disabled={assignLoading}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors disabled:opacity-60"
              >
                {assignLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
                Valider
              </button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ─── TRANSPORTER ACTION PANEL ──────────────────────────────────── */}
      {canAct && !isTerminal && (
        <Card className="border-blue-200 bg-blue-50/50">
          <CardContent className="p-5">
            <p className="text-xs font-bold text-blue-600 uppercase tracking-wide mb-3">
              Action requise
            </p>

            {actionError && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 text-sm mb-3">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                {actionError}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              {nextAction && (
                <button
                  onClick={() => updateStatus(nextAction.next)}
                  disabled={actionLoading}
                  className={`flex items-center gap-2 px-5 py-2.5 text-white font-bold text-sm rounded-lg transition-colors disabled:opacity-60 ${nextAction.color}`}
                >
                  {actionLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle className="w-4 h-4" />
                  )}
                  {nextAction.label}
                </button>
              )}

              {!["ASSIGNED"].includes(delivery.status) && (
                <button
                  onClick={markFailed}
                  disabled={actionLoading}
                  className="flex items-center gap-2 px-5 py-2.5 bg-red-50 text-red-600 border border-red-200 font-semibold text-sm rounded-lg hover:bg-red-100 transition-colors disabled:opacity-60"
                >
                  <AlertTriangle className="w-4 h-4" />
                  Signaler un échec
                </button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ─── PROGRESS TRACKER ──────────────────────────────────────────── */}
      {!["FAILED", "CANCELLED"].includes(delivery.status) && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Navigation className="w-4 h-4 text-green-600" /> Progression
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-0">
              {STATUS_STEPS.map((step, i) => {
                const done = i <= currentStepIndex;
                const active = i === currentStepIndex;
                const isLast = i === STATUS_STEPS.length - 1;
                return (
                  <div key={step.key} className="flex items-center flex-1 min-w-0">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-base transition-all ${
                          done
                            ? active
                              ? "bg-green-600 shadow-lg shadow-green-200 scale-110"
                              : "bg-green-500"
                            : "bg-gray-100"
                        }`}
                      >
                        {step.icon}
                      </div>
                      <p
                        className={`text-xs text-center mt-1.5 leading-tight max-w-[70px] ${
                          active ? "font-bold text-green-700" : done ? "text-green-600" : "text-gray-400"
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                    {!isLast && (
                      <div
                        className={`h-0.5 flex-1 mx-1 mb-5 rounded-full transition-colors ${
                          i < currentStepIndex ? "bg-green-500" : "bg-gray-200"
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {delivery.status === "FAILED" && (
        <Card className="border-red-200 bg-red-50/40">
          <CardContent className="p-5 flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-red-500 flex-shrink-0" />
            <div>
              <p className="font-bold text-red-700">Livraison échouée</p>
              <p className="text-sm text-red-600">Cette livraison a été marquée comme échouée.</p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        {/* ─── ADDRESSES ─────────────────────────────────────────────── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="w-4 h-4 text-green-600" /> Adresses
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 bg-orange-50 border border-orange-100 rounded-lg">
              <p className="text-xs font-bold text-orange-600 uppercase tracking-wide mb-1">
                📦 Point de collecte
              </p>
              <p className="text-sm text-gray-900 font-medium">
                {delivery.pickupAddress ?? (
                  <span className="text-gray-400 italic">Adresse non renseignée</span>
                )}
              </p>
              {delivery.pickedUpAt && (
                <p className="text-xs text-orange-600 mt-1 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  Collecté le {formatDateTime(delivery.pickedUpAt)}
                </p>
              )}
            </div>

            <div className="p-3 bg-green-50 border border-green-100 rounded-lg">
              <p className="text-xs font-bold text-green-600 uppercase tracking-wide mb-1">
                🏠 Adresse de livraison
              </p>
              <p className="text-sm text-gray-900 font-medium">
                {delivery.deliveryAddress ?? (
                  <span className="text-gray-400 italic">Adresse non renseignée</span>
                )}
              </p>
              {delivery.deliveredAt && (
                <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  Livré le {formatDateTime(delivery.deliveredAt)}
                </p>
              )}
            </div>

            {delivery.scheduledAt && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="w-4 h-4 text-gray-400" />
                Prévue le <span className="font-semibold">{formatDate(delivery.scheduledAt)}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ─── CONTACTS ──────────────────────────────────────────────── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <User className="w-4 h-4 text-green-600" /> Contacts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Buyer */}
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">
                Client (destinataire)
              </p>
              <div className="space-y-1">
                <p className="font-semibold text-gray-900 text-sm">{delivery.order.buyer.name}</p>
                <a
                  href={`mailto:${delivery.order.buyer.email}`}
                  className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-green-700"
                >
                  <Mail className="w-3 h-3" />
                  {delivery.order.buyer.email}
                </a>
                {delivery.order.buyer.phone && (
                  <a
                    href={`tel:${delivery.order.buyer.phone}`}
                    className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-green-700"
                  >
                    <Phone className="w-3 h-3" />
                    {delivery.order.buyer.phone}
                  </a>
                )}
              </div>
            </div>

            <div className="border-t border-gray-50" />

            {/* Producer */}
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">
                Producteur (expéditeur)
              </p>
              <div className="space-y-1">
                <p className="font-semibold text-gray-900 text-sm">{delivery.order.producer.name}</p>
                <a
                  href={`mailto:${delivery.order.producer.email}`}
                  className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-green-700"
                >
                  <Mail className="w-3 h-3" />
                  {delivery.order.producer.email}
                </a>
                {delivery.order.producer.phone && (
                  <a
                    href={`tel:${delivery.order.producer.phone}`}
                    className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-green-700"
                  >
                    <Phone className="w-3 h-3" />
                    {delivery.order.producer.phone}
                  </a>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ─── ORDER ITEMS ─────────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Package className="w-4 h-4 text-green-600" />
            Contenu de la commande — {delivery.order.orderNumber}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-2.5 font-medium text-gray-600">Produit</th>
                <th className="text-center px-4 py-2.5 font-medium text-gray-600">Qté</th>
                <th className="text-right px-4 py-2.5 font-medium text-gray-600">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {delivery.order.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 text-gray-900 font-medium">
                    {item.product.name}
                  </td>
                  <td className="px-4 py-3 text-center text-gray-600">
                    {item.quantity} {item.product.unit}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900">
                    {formatCurrency(Number(item.total), delivery.order.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-gray-200 bg-gray-50">
                <td colSpan={2} className="px-4 py-3 font-bold text-gray-900">
                  Total commande
                </td>
                <td className="px-4 py-3 text-right font-extrabold text-green-700">
                  {formatCurrency(Number(delivery.order.totalAmount), delivery.order.currency)}
                </td>
              </tr>
            </tfoot>
          </table>
        </CardContent>
      </Card>

      {delivery.notes && (
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Notes</p>
            <p className="text-sm text-gray-700">{delivery.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
