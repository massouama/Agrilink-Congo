"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, CheckCircle, CreditCard } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

const PAYMENT_METHODS = [
  "Airtel Money",
  "Orange Money",
  "MTN Mobile Money",
  "Flutterwave",
  "Virement bancaire",
  "Virement SWIFT",
  "Espèces",
  "Chèque",
  "Autre",
] as const;

type PaymentMethod = (typeof PAYMENT_METHODS)[number];

interface Props {
  invoiceId: string;
  invoiceNumber: string;
  totalAmount: number;
  paidAmount: number;
  remaining: number;
  currency: string;
  orderNumber: string;
}

export function CheckoutPaymentForm({
  invoiceId,
  invoiceNumber,
  remaining,
  currency,
  orderNumber,
}: Props) {
  const router = useRouter();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Airtel Money");
  const [amount, setAmount] = useState(remaining.toString());
  const [reference, setReference] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const amountNum = parseFloat(amount) || 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (amountNum <= 0 || amountNum > remaining) {
      setError(`Le montant doit être compris entre 1 et ${formatCurrency(remaining)}`);
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId,
          amount: amountNum,
          paymentMethod,
          transactionReference: reference.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Erreur lors du paiement");
        return;
      }

      setSuccess(true);
      // Refresh page data after 1.5s
      setTimeout(() => router.refresh(), 1500);
    } catch {
      setError("Impossible de traiter le paiement. Réessayez.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="text-center py-6">
        <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
        <p className="font-bold text-green-800 text-lg">Paiement enregistré !</p>
        <p className="text-sm text-gray-500 mt-1">
          Votre paiement pour la commande {orderNumber} a été enregistré avec succès.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <p className="text-sm text-gray-500 mb-4">
          Facture <strong>{invoiceNumber}</strong> · Reste à payer :{" "}
          <strong className="text-amber-600">{formatCurrency(remaining)} {currency}</strong>
        </p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Amount */}
      <div>
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
          Montant à payer ({currency}) *
        </label>
        <input
          type="number"
          min="1"
          max={remaining}
          step="1"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          required
        />
        <p className="text-xs text-gray-400 mt-1">
          Vous pouvez payer partiellement ou la totalité ({formatCurrency(remaining)})
        </p>
      </div>

      {/* Payment method */}
      <div>
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
          Mode de paiement *
        </label>
        <div className="grid grid-cols-2 gap-2">
          {PAYMENT_METHODS.map((method) => (
            <button
              key={method}
              type="button"
              onClick={() => setPaymentMethod(method)}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-medium transition-all text-left ${
                paymentMethod === method
                  ? "border-green-500 bg-green-50 text-green-800"
                  : "border-gray-200 text-gray-700 hover:border-gray-300"
              }`}
            >
              <CreditCard className="w-3.5 h-3.5 flex-shrink-0" />
              {method}
            </button>
          ))}
        </div>
      </div>

      {/* Reference */}
      <div>
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
          Référence de transaction <span className="font-normal text-gray-400">(facultatif)</span>
        </label>
        <input
          type="text"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          placeholder="ID de transaction, reçu..."
        />
      </div>

      <button
        type="submit"
        disabled={loading || amountNum <= 0}
        className="w-full py-3 bg-green-600 text-white text-sm font-bold rounded-lg hover:bg-green-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
      >
        {loading ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> Enregistrement...</>
        ) : (
          <>
            <CheckCircle className="w-4 h-4" />
            Valider le paiement de {amountNum > 0 ? formatCurrency(amountNum) : "…"}
          </>
        )}
      </button>
    </form>
  );
}
