"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/status/status-badge";
import { INVOICE_TRANSITIONS } from "@/lib/status-transitions";
import { InvoiceStatus } from "@prisma/client";
import { formatCurrency } from "@/lib/utils";
import { Settings2, CreditCard, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Brouillon",
  ISSUED: "Émise",
  PENDING_PAYMENT: "En attente de paiement",
  PARTIALLY_PAID: "Partiellement payée",
  PAID: "Payée",
  OVERDUE: "En retard",
  CANCELLED: "Annulée",
  DISPUTED: "Contestée",
  REFUNDED: "Remboursée",
};

const PAYMENT_METHODS = [
  { value: "Airtel Money", label: "Airtel Money (Congo)" },
  { value: "Orange Money", label: "Orange Money (Congo)" },
  { value: "MTN Mobile Money", label: "MTN Mobile Money" },
  { value: "Flutterwave", label: "Flutterwave (Carte / Mobile)" },
  { value: "Stripe", label: "Stripe (Carte internationale)" },
  { value: "Virement bancaire", label: "Virement bancaire local" },
  { value: "Virement SWIFT", label: "Virement SWIFT international" },
  { value: "Espèces", label: "Espèces" },
  { value: "Chèque", label: "Chèque" },
  { value: "Autre", label: "Autre" },
];

interface InvoiceStatusActionsProps {
  invoiceId: string;
  currentStatus: string;
  sessionUserId: string;
  sessionUserRole: string;
  buyerId: string;
  producerId: string;
  remainingAmount: number;
  currency: string;
}

export function InvoiceStatusActions({
  invoiceId,
  currentStatus,
  sessionUserId,
  sessionUserRole,
  buyerId,
  producerId,
  remainingAmount,
  currency,
}: InvoiceStatusActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Status change state
  const [newStatus, setNewStatus] = useState("");
  const [note, setNote] = useState("");

  // Payment state
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(String(remainingAmount));
  const [paymentMethod, setPaymentMethod] = useState("Airtel Money");
  const [transactionRef, setTransactionRef] = useState("");

  const isAdmin = sessionUserRole === "ADMIN";
  const isBuyer = sessionUserRole === "BUYER" && sessionUserId === buyerId;
  const canChangeStatus = isAdmin;
  const canPay = (isAdmin || isBuyer) && remainingAmount > 0 &&
    !["PAID", "CANCELLED", "REFUNDED"].includes(currentStatus);

  const availableTransitions = INVOICE_TRANSITIONS[currentStatus as InvoiceStatus] ?? [];

  async function handleStatusChange(e: React.FormEvent) {
    e.preventDefault();
    if (!newStatus) return;
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch(`/api/invoices/${invoiceId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, note }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");

      setSuccess("Statut mis à jour avec succès");
      setNewStatus("");
      setNote("");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePayment(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId,
          amount: parseFloat(paymentAmount),
          paymentMethod,
          transactionReference: transactionRef || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");

      setSuccess("Paiement enregistré avec succès");
      setShowPaymentForm(false);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 bg-green-50 border border-green-100 rounded-lg text-green-700 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {success}
        </div>
      )}

      {/* Status change */}
      {canChangeStatus && availableTransitions.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Settings2 className="w-4 h-4" />
              Changer le statut
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStatusChange} className="space-y-3">
              <Select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                required
              >
                <option value="">Sélectionner un statut...</option>
                {availableTransitions.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s] ?? s}
                  </option>
                ))}
              </Select>
              <Input
                placeholder="Note (optionnel)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <Button type="submit" size="sm" className="w-full" isLoading={loading} disabled={!newStatus}>
                Confirmer le changement
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Register payment */}
      {canPay && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <CreditCard className="w-4 h-4" />
              Enregistrer un paiement
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!showPaymentForm ? (
              <div className="space-y-2">
                <p className="text-sm text-gray-500">
                  Reste à payer:{" "}
                  <span className="font-semibold text-gray-900">
                    {formatCurrency(remainingAmount, currency)}
                  </span>
                </p>
                <Button
                  size="sm"
                  className="w-full"
                  onClick={() => setShowPaymentForm(true)}
                >
                  Enregistrer un paiement
                </Button>
              </div>
            ) : (
              <form onSubmit={handlePayment} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Montant ({currency})
                  </label>
                  <Input
                    type="number"
                    min="1"
                    max={remainingAmount}
                    step="1"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Mode de paiement
                  </label>
                  <Select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Référence transaction (optionnel)
                  </label>
                  <Input
                    placeholder="Ex: TXN-123456"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => setShowPaymentForm(false)}
                  >
                    Annuler
                  </Button>
                  <Button type="submit" size="sm" className="flex-1" isLoading={loading}>
                    Confirmer
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      )}

      {/* Current status display */}
      {!canChangeStatus && (
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500 font-semibold uppercase mb-2">Statut actuel</p>
            <StatusBadge status={currentStatus} type="invoice" />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
