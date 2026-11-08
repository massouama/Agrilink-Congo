"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { Wallet, ArrowLeft, CheckCircle, Loader2, AlertTriangle } from "lucide-react";
import Link from "next/link";

type PayoutData = {
  id: string;
  amount: number | string;
  currency: string;
  status: string;
  paymentMethod: string | null;
  reference: string | null;
  notes: string | null;
  processedAt: string | null;
  createdAt: string;
  transporter: { id: string; name: string; email: string; phone: string | null };
  delivery: {
    id: string;
    deliveredAt: string | null;
    pickupAddress: string | null;
    deliveryAddress: string | null;
    order: { orderNumber: string; buyer: { name: string } };
  };
};

const PAYMENT_METHODS = [
  "Airtel Money",
  "Orange Money",
  "MTN Mobile Money",
  "Virement bancaire",
  "Espèces",
  "Autre",
];

const STATUS_OPTIONS = [
  { value: "PROCESSING", label: "Marquer en cours de traitement" },
  { value: "PAID", label: "Marquer comme versé" },
  { value: "FAILED", label: "Marquer comme échoué" },
];

export default function PayoutDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const id = params.id as string;

  const [payout, setPayout] = useState<PayoutData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [newStatus, setNewStatus] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Airtel Money");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    fetch(`/api/payouts/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else setPayout(data.payout);
      })
      .catch(() => setError("Impossible de charger le virement"))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!newStatus) return;
    setUpdating(true);
    setUpdateError(null);

    try {
      const res = await fetch(`/api/payouts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, paymentMethod, reference, notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      setSuccess(true);
      setTimeout(() => router.push("/dashboard/earnings"), 1500);
    } catch (err: any) {
      setUpdateError(err.message);
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 text-green-600 animate-spin" />
      </div>
    );
  }

  if (error || !payout) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <AlertTriangle className="w-10 h-10 text-red-400 mb-3" />
        <p className="text-gray-700 font-semibold">{error ?? "Virement introuvable"}</p>
        <Link href="/dashboard/earnings" className="mt-4 text-sm text-green-600 hover:underline">
          ← Retour aux gains
        </Link>
      </div>
    );
  }

  const isAdmin = session?.user?.role === "ADMIN";
  const alreadyPaid = payout.status === "PAID";

  return (
    <div className="space-y-6 max-w-2xl">
      <Link
        href="/dashboard/earnings"
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-green-700 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Retour aux gains
      </Link>

      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
          <Wallet className="w-5 h-5 text-green-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Virement transporteur</h1>
          <p className="text-sm text-gray-500">Commande {payout.delivery.order.orderNumber}</p>
        </div>
      </div>

      {success && (
        <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          Virement mis à jour avec succès. Redirection...
        </div>
      )}

      {/* Summary */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500 font-semibold uppercase mb-1">Transporteur</p>
              <p className="font-semibold text-gray-900">{payout.transporter.name}</p>
              <p className="text-sm text-gray-500">{payout.transporter.email}</p>
              {payout.transporter.phone && (
                <p className="text-sm text-gray-500">{payout.transporter.phone}</p>
              )}
            </div>
            <div>
              <p className="text-xs text-gray-500 font-semibold uppercase mb-1">Livraison</p>
              <p className="font-semibold text-gray-900">Commande {payout.delivery.order.orderNumber}</p>
              <p className="text-sm text-gray-500">Client: {payout.delivery.order.buyer.name}</p>
              {payout.delivery.deliveredAt && (
                <p className="text-sm text-gray-500">
                  Livré le {formatDate(payout.delivery.deliveredAt)}
                </p>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 font-semibold uppercase mb-1">Montant à verser</p>
              <p className="text-3xl font-extrabold text-green-700">
                {formatCurrency(Number(payout.amount), payout.currency)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500 font-semibold uppercase mb-1">Statut actuel</p>
              <span className={`inline-flex px-3 py-1 rounded-full text-sm font-bold border ${
                payout.status === "PAID" ? "bg-green-50 text-green-700 border-green-200" :
                payout.status === "PROCESSING" ? "bg-blue-50 text-blue-700 border-blue-200" :
                payout.status === "FAILED" ? "bg-red-50 text-red-700 border-red-200" :
                "bg-yellow-50 text-yellow-700 border-yellow-200"
              }`}>
                {payout.status === "PAID" ? "Versé" :
                 payout.status === "PROCESSING" ? "En cours" :
                 payout.status === "FAILED" ? "Échoué" : "En attente"}
              </span>
            </div>
          </div>

          {payout.paymentMethod && (
            <div className="text-sm text-gray-500">
              Méthode: <span className="font-medium text-gray-700">{payout.paymentMethod}</span>
              {payout.reference && (
                <> · Réf: <span className="font-mono font-medium text-gray-700">{payout.reference}</span></>
              )}
            </div>
          )}
          {payout.processedAt && (
            <p className="text-sm text-gray-500">
              Traité le {formatDateTime(payout.processedAt)}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Admin action form */}
      {isAdmin && !alreadyPaid && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Traiter le virement</CardTitle>
          </CardHeader>
          <CardContent>
            {updateError && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 text-sm mb-4">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                {updateError}
              </div>
            )}
            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Nouveau statut *</label>
                <Select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} required>
                  <option value="">Sélectionner...</option>
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Méthode de paiement</label>
                <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Référence transaction</label>
                <Input
                  placeholder="Ex: AM-12345678"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
                <Input
                  placeholder="Commentaire (optionnel)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" isLoading={updating} disabled={!newStatus}>
                Confirmer
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
