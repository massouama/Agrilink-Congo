"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Truck, CheckCircle, AlertTriangle } from "lucide-react";

interface Transporter {
  id: string;
  name: string;
  phone: string | null;
}

interface DeliveryAssignFormProps {
  deliveryId: string;
  currentTransporterId: string | null;
  transporters: Transporter[];
}

const STATUS_TRANSITIONS: { value: string; label: string; variant: string }[] = [
  { value: "ASSIGNED", label: "Assigner", variant: "primary" },
  { value: "UNASSIGNED", label: "Retirer transporteur", variant: "danger" },
  { value: "CANCELLED", label: "Annuler", variant: "danger" },
  { value: "DELIVERED", label: "Marquer livrée", variant: "success" },
  { value: "FAILED", label: "Marquer échouée", variant: "warning" },
];

export function DeliveryAssignForm({
  deliveryId,
  currentTransporterId,
  transporters,
}: DeliveryAssignFormProps) {
  const router = useRouter();
  const [selectedTransporterId, setSelectedTransporterId] = useState(
    currentTransporterId ?? ""
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function assignTransporter() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/deliveries/${deliveryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transporterId: selectedTransporterId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      setSuccess(
        selectedTransporterId
          ? "Transporteur assigné avec succès."
          : "Transporteur retiré."
      );
      setTimeout(() => setSuccess(null), 4000);
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(newStatus: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/deliveries/${deliveryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 text-sm">
          <AlertTriangle className="w-4 h-4" /> {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
          <CheckCircle className="w-4 h-4" /> {success}
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
          Assigner un transporteur
        </label>
        <div className="flex items-center gap-3">
          <select
            value={selectedTransporterId}
            onChange={(e) => setSelectedTransporterId(e.target.value)}
            className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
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
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Truck className="w-4 h-4" />}
            Valider
          </button>
        </div>
      </div>
    </div>
  );
}
