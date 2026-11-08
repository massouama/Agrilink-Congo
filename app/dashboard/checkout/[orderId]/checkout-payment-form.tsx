"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, CheckCircle, CreditCard, Smartphone, ChevronDown } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

const MANUAL_METHODS = [
  "Virement bancaire",
  "Virement SWIFT",
  "Espèces",
  "Chèque",
  "Autre",
] as const;

type ManualMethod = (typeof MANUAL_METHODS)[number];

interface Props {
  invoiceId: string;
  invoiceNumber: string;
  totalAmount: number;
  paidAmount: number;
  remaining: number;
  currency: string;
  orderNumber: string;
  orderId: string;
}

export function CheckoutPaymentForm({
  invoiceId,
  invoiceNumber,
  remaining,
  currency,
  orderNumber,
  orderId,
}: Props) {
  const router = useRouter();
  const [cinetLoading, setCinetLoading] = useState(false);
  const [cinetError, setCinetError] = useState<string | null>(null);

  const [showManual, setShowManual] = useState(false);
  const [manualMethod, setManualMethod] = useState<ManualMethod>("Virement bancaire");
  const [amount, setAmount] = useState(remaining.toString());
  const [reference, setReference] = useState("");
  const [manualLoading, setManualLoading] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);
  const [manualSuccess, setManualSuccess] = useState(false);

  async function handleCinetPay() {
    setCinetLoading(true);
    setCinetError(null);
    try {
      const res = await fetch("/api/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, orderId, amount: remaining }),
      });
      const data = await res.json() as { paymentUrl?: string; error?: string };
      if (!res.ok || !data.paymentUrl) {
        setCinetError(data.error ?? "Erreur lors de l'initiation du paiement");
        return;
      }
      window.location.href = data.paymentUrl;
    } catch {
      setCinetError("Impossible de joindre le service de paiement. Réessayez.");
    } finally {
      setCinetLoading(false);
    }
  }

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amountNum = parseFloat(amount) || 0;
    if (amountNum <= 0 || amountNum > remaining) {
      setManualError(`Le montant doit être compris entre 1 et ${formatCurrency(remaining)}`);
      return;
    }
    setManualLoading(true);
    setManualError(null);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId,
          amount: amountNum,
          paymentMethod: manualMethod,
          transactionReference: reference.trim() || undefined,
        }),
      });
      const data = await res.json() as { error?: string };
      if (!res.ok) { setManualError(data.error ?? "Erreur"); return; }
      setManualSuccess(true);
      setTimeout(() => router.refresh(), 1500);
    } catch {
      setManualError("Impossible de traiter le paiement. Réessayez.");
    } finally {
      setManualLoading(false);
    }
  }

  if (manualSuccess) {
    return (
      <div className="text-center py-6">
        <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
        <p className="font-bold text-green-800 text-lg">Paiement enregistré !</p>
        <p className="text-sm text-gray-500 mt-1">
          Votre paiement pour la commande {orderNumber} a bien été enregistré.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-gray-500">
        Facture <strong>{invoiceNumber}</strong> · Reste à payer :{" "}
        <strong className="text-amber-600">{formatCurrency(remaining)} {currency}</strong>
      </p>

      {/* CinetPay — Mobile Money */}
      <div className="rounded-xl border border-green-200 bg-green-50 p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <Smartphone className="w-5 h-5 text-green-600" />
          <div>
            <p className="font-semibold text-green-900 text-sm">Payer par Mobile Money</p>
            <p className="text-xs text-green-700">Airtel Money · Wave · MTN · Orange Money</p>
          </div>
        </div>

        {cinetError && (
          <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 text-sm">
            {cinetError}
          </div>
        )}

        <button
          type="button"
          onClick={handleCinetPay}
          disabled={cinetLoading}
          className="w-full py-3 bg-green-600 text-white text-sm font-bold rounded-lg hover:bg-green-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {cinetLoading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Redirection en cours...</>
          ) : (
            <>
              <Smartphone className="w-4 h-4" />
              Payer {formatCurrency(remaining)} via Mobile Money
            </>
          )}
        </button>

        <p className="text-xs text-green-700 text-center">
          Vous serez redirigé vers CinetPay. Paiement sécurisé.
        </p>
      </div>

      {/* Manual payment (bank transfer, cash, etc.) */}
      <div>
        <button
          type="button"
          onClick={() => setShowManual((v) => !v)}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          <ChevronDown className={`w-4 h-4 transition-transform ${showManual ? "rotate-180" : ""}`} />
          Autre mode de paiement (virement, espèces…)
        </button>

        {showManual && (
          <form onSubmit={handleManualSubmit} className="mt-4 space-y-4 border border-gray-100 rounded-xl p-4">
            {manualError && (
              <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 text-sm">
                {manualError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                Montant ({currency}) *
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
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                Mode de paiement *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {MANUAL_METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setManualMethod(m)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-all text-left ${
                      manualMethod === m
                        ? "border-green-500 bg-green-50 text-green-800"
                        : "border-gray-200 text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5 flex-shrink-0" />
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                Référence <span className="font-normal text-gray-400">(facultatif)</span>
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="ID de transaction, reçu…"
              />
            </div>

            <button
              type="submit"
              disabled={manualLoading}
              className="w-full py-3 bg-gray-800 text-white text-sm font-bold rounded-lg hover:bg-gray-900 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {manualLoading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Enregistrement...</>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Confirmer le paiement manuel
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
