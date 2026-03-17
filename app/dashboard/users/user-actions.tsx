"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle,
  Ban,
  XCircle,
  UserX,
  ChevronDown,
  Loader2,
  ShieldCheck,
} from "lucide-react";

interface UserActionsProps {
  userId: string;
  currentStatus: string;
  currentRole: string;
  userName: string;
}

const STATUS_ACTIONS = [
  {
    status: "ACTIVE",
    label: "Activer",
    icon: <CheckCircle className="w-4 h-4 text-green-600" />,
    confirm: (name: string) => `Activer le compte de ${name} ?`,
  },
  {
    status: "SUSPENDED",
    label: "Suspendre",
    icon: <Ban className="w-4 h-4 text-amber-600" />,
    confirm: (name: string) => `Suspendre le compte de ${name} ?`,
  },
  {
    status: "REJECTED",
    label: "Rejeter",
    icon: <XCircle className="w-4 h-4 text-red-600" />,
    confirm: (name: string) => `Rejeter le compte de ${name} ?`,
  },
  {
    status: "DISABLED",
    label: "Désactiver",
    icon: <UserX className="w-4 h-4 text-gray-600" />,
    confirm: (name: string) => `Désactiver définitivement le compte de ${name} ?`,
  },
];

const ROLE_ACTIONS = [
  { role: "BUYER", label: "Client" },
  { role: "PRODUCER", label: "Producteur" },
  { role: "TRANSPORTER", label: "Transporteur" },
];

export function UserActions({ userId, currentStatus, currentRole, userName }: UserActionsProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function applyAction(body: object) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setLoading(false);
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      {error && (
        <p className="text-xs text-red-600 mb-1">{error}</p>
      )}
      <button
        onClick={() => setOpen((v) => !v)}
        disabled={loading}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <ShieldCheck className="w-3.5 h-3.5" />
        )}
        Actions
        <ChevronDown className="w-3 h-3" />
      </button>

      {open && (
        <>
          {/* Click-away overlay */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-xl border border-gray-100 shadow-lg z-20 overflow-hidden">
            <div className="px-3 py-2 border-b border-gray-50">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Statut</p>
            </div>
            {STATUS_ACTIONS.filter((a) => a.status !== currentStatus).map((action) => (
              <button
                key={action.status}
                onClick={() => {
                  if (!confirm(action.confirm(userName))) return;
                  applyAction({ status: action.status });
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left"
              >
                {action.icon}
                {action.label}
              </button>
            ))}
            <div className="px-3 py-2 border-t border-gray-50 mt-1">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Rôle</p>
            </div>
            {ROLE_ACTIONS.filter((a) => a.role !== currentRole).map((action) => (
              <button
                key={action.role}
                onClick={() => {
                  if (!confirm(`Changer le rôle de ${userName} en "${action.label}" ?`)) return;
                  applyAction({ role: action.role });
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left"
              >
                <span className="w-4 h-4 rounded-full bg-gray-100 flex-shrink-0" />
                {action.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
