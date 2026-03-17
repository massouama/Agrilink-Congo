"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, AlertTriangle, ChevronRight } from "lucide-react";

interface OrderStatusFormProps {
  orderId: string;
  currentStatus: string;
  role: string;
  availableTransitions: { value: string; label: string; variant: string }[];
}

const VARIANT_CLASSES: Record<string, string> = {
  primary: "bg-green-600 text-white hover:bg-green-700",
  warning: "bg-amber-500 text-white hover:bg-amber-600",
  danger: "bg-red-600 text-white hover:bg-red-700",
  default: "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200",
};

export function OrderStatusForm({
  orderId,
  currentStatus,
  availableTransitions,
}: OrderStatusFormProps) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showNote, setShowNote] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);

  async function applyStatus(newStatus: string) {
    setLoading(newStatus);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, note: note || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      setNote("");
      setShowNote(false);
      setPendingStatus(null);
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setLoading(null);
    }
  }

  if (availableTransitions.length === 0) return null;

  return (
    <div className="space-y-3">
      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 text-sm">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {availableTransitions.map((t) => (
          <button
            key={t.value}
            onClick={() => {
              if (t.value === "DISPUTED" || t.value === "CANCELLED") {
                setPendingStatus(t.value);
                setShowNote(true);
              } else {
                applyStatus(t.value);
              }
            }}
            disabled={!!loading}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60 ${
              VARIANT_CLASSES[t.variant] ?? VARIANT_CLASSES.default
            }`}
          >
            {loading === t.value ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
            {t.label}
          </button>
        ))}
      </div>

      {showNote && pendingStatus && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-3">
          <p className="text-sm font-medium text-amber-800">
            {pendingStatus === "DISPUTED"
              ? "Motif du litige (optionnel)"
              : "Motif d'annulation (optionnel)"}
          </p>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Décrivez la raison..."
            className="w-full px-3 py-2 border border-amber-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
          />
          <div className="flex gap-2">
            <button
              onClick={() => applyStatus(pendingStatus)}
              disabled={!!loading}
              className="px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-semibold hover:bg-amber-700 transition-colors disabled:opacity-60 flex items-center gap-1.5"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Confirmer
            </button>
            <button
              onClick={() => { setShowNote(false); setPendingStatus(null); setNote(""); }}
              className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg text-sm hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {currentStatus === "DELIVERED" && (
        <p className="text-xs text-gray-400 mt-1">
          La commande a été livrée. Vous pouvez ouvrir un litige si nécessaire.
        </p>
      )}
    </div>
  );
}
