"use client";

import { useState } from "react";
import { Loader2, Smartphone } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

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
  orderId,
}: Props) {
  const [cinetLoading, setCinetLoading] = useState(false);
  const [cinetError, setCinetError] = useState<string | null>(null);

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

  return (
    <div className="space-y-5">
      <p className="text-sm text-gray-500">
        Facture <strong>{invoiceNumber}</strong> · Reste à payer :{" "}
        <strong className="text-amber-600">{formatCurrency(remaining)}</strong>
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
          className="btn-main w-full py-3 text-sm font-bold rounded-lg disabled:opacity-60 flex items-center justify-center gap-2"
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

      <p className="text-sm text-gray-500">
        Pour payer par virement, chèque ou en espèces, écrivez à{" "}
        <a
          href={`mailto:contact@agrilink.cg?subject=${encodeURIComponent(`Paiement de la facture ${invoiceNumber}`)}`}
          className="font-medium text-green-700 underline"
        >
          contact@agrilink.cg
        </a>
        . La facture passe à « payée » dès que nous avons reçu l&apos;argent.
      </p>
    </div>
  );
}
