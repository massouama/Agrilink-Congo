"use client";

import { useState, useEffect } from "react";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Globe,
  Edit2,
  Save,
  X,
  CheckCircle,
  Clock,
  AlertTriangle,
  ShieldOff,
  Loader2,
  BadgeCheck,
} from "lucide-react";

type UserProfile = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  clientType: string | null;
  status: string;
  address: string | null;
  city: string | null;
  country: string;
  createdAt: string;
};

const ROLE_LABELS: Record<string, string> = {
  BUYER: "Acheteur",
  PRODUCER: "Producteur",
  TRANSPORTER: "Transporteur",
  ADMIN: "Administrateur",
};

const CLIENT_TYPE_LABELS: Record<string, string> = {
  DISTRIBUTOR: "Distributeur",
  RESTAURANT_HOTEL: "Restaurant / Hôtel",
  PROCESSOR: "Transformateur",
  INDIVIDUAL: "Particulier",
};

function StatusBadge({ status }: { status: string }) {
  const configs: Record<string, { label: string; icon: React.ReactNode; cls: string }> = {
    ACTIVE: {
      label: "Compte vérifié et actif",
      icon: <CheckCircle className="w-4 h-4" />,
      cls: "bg-green-50 text-green-700 border-green-200",
    },
    PENDING_VERIFICATION: {
      label: "En attente de vérification",
      icon: <Clock className="w-4 h-4" />,
      cls: "bg-amber-50 text-amber-700 border-amber-200",
    },
    SUSPENDED: {
      label: "Compte suspendu",
      icon: <ShieldOff className="w-4 h-4" />,
      cls: "bg-red-50 text-red-700 border-red-200",
    },
    REJECTED: {
      label: "Compte rejeté",
      icon: <AlertTriangle className="w-4 h-4" />,
      cls: "bg-red-50 text-red-700 border-red-200",
    },
    DISABLED: {
      label: "Compte désactivé",
      icon: <ShieldOff className="w-4 h-4" />,
      cls: "bg-gray-100 text-gray-600 border-gray-200",
    },
  };
  const cfg = configs[status] ?? configs["PENDING_VERIFICATION"];
  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm font-medium ${cfg.cls}`}>
      {cfg.icon}
      {cfg.label}
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string | null }) {
  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-50 last:border-0">
      <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center flex-shrink-0 mt-0.5">
        <span className="text-gray-400">{icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-sm font-medium text-gray-900 mt-0.5 truncate">{value || <span className="text-gray-400 italic">Non renseigné</span>}</p>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    city: "",
    country: "",
  });

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
          setForm({
            name: data.user.name ?? "",
            phone: data.user.phone ?? "",
            address: data.user.address ?? "",
            city: data.user.city ?? "",
            country: data.user.country ?? "Congo",
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function startEdit() {
    if (!user) return;
    setForm({
      name: user.name ?? "",
      phone: user.phone ?? "",
      address: user.address ?? "",
      city: user.city ?? "",
      country: user.country ?? "Congo",
    });
    setSaveError(null);
    setSaveSuccess(false);
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setSaveError(null);
  }

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error ?? "Erreur lors de la sauvegarde");
        return;
      }
      setUser(data.user);
      setEditing(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch {
      setSaveError("Impossible de sauvegarder. Réessayez.");
    } finally {
      setSaving(false);
    }
  }

  function initials(name: string) {
    return name
      .split(" ")
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-green-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-24 text-gray-500">
        <User className="w-10 h-10 mx-auto mb-3 text-gray-300" />
        <p>Profil introuvable</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center">
          <User className="w-5 h-5 text-green-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Mon profil</h1>
          <p className="text-sm text-gray-500">Gérez vos informations personnelles</p>
        </div>
      </div>

      {/* Success banner */}
      {saveSuccess && (
        <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl text-green-800">
          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
          <p className="font-medium text-sm">Profil mis à jour avec succès.</p>
        </div>
      )}

      {/* Identity card */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="p-6 flex items-center gap-5 border-b border-gray-50">
          {/* Avatar */}
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center flex-shrink-0 shadow-md">
            <span className="text-white text-xl font-bold">{initials(user.name)}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold text-gray-900 truncate">{user.name}</h2>
            <p className="text-sm text-gray-500">{user.email}</p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span className="text-xs bg-green-100 text-green-700 font-semibold px-2.5 py-0.5 rounded-full">
                {ROLE_LABELS[user.role] ?? user.role}
              </span>
              {user.clientType && (
                <span className="text-xs bg-blue-50 text-blue-700 font-medium px-2.5 py-0.5 rounded-full">
                  {CLIENT_TYPE_LABELS[user.clientType] ?? user.clientType}
                </span>
              )}
            </div>
          </div>
          {!editing && (
            <button
              onClick={startEdit}
              className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium flex-shrink-0"
            >
              <Edit2 className="w-3.5 h-3.5" /> Modifier
            </button>
          )}
        </div>

        {/* Verification status */}
        <div className="px-6 py-4 border-b border-gray-50">
          <p className="text-xs text-gray-400 uppercase tracking-wide font-medium mb-2">Statut du compte</p>
          <div className="flex items-center gap-3">
            <StatusBadge status={user.status} />
            {user.status === "ACTIVE" && (
              <BadgeCheck className="w-5 h-5 text-green-500" />
            )}
          </div>
          {user.status === "PENDING_VERIFICATION" && (
            <p className="text-xs text-amber-600 mt-2">
              Votre compte est en cours de vérification par notre équipe. Vous serez notifié une fois validé.
            </p>
          )}
        </div>

        {/* Info section */}
        {editing ? (
          <div className="p-6 space-y-4">
            {saveError && (
              <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 text-sm">
                {saveError}
              </div>
            )}
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  Nom complet *
                </label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="Votre nom complet"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  Téléphone
                </label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="+242 06 000 00 00"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  Adresse
                </label>
                <input
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="Rue, quartier..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                    Ville
                  </label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Brazzaville"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                    Pays
                  </label>
                  <input
                    value={form.country}
                    onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Congo"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={handleSave}
                disabled={saving || !form.name.trim()}
                className="flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-semibold disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {saving ? "Sauvegarde..." : "Enregistrer"}
              </button>
              <button
                onClick={cancelEdit}
                disabled={saving}
                className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
              >
                <X className="w-4 h-4" /> Annuler
              </button>
            </div>
          </div>
        ) : (
          <div className="px-6 py-2">
            <InfoRow icon={<Mail className="w-4 h-4" />} label="Adresse e-mail" value={user.email} />
            <InfoRow icon={<Phone className="w-4 h-4" />} label="Téléphone" value={user.phone} />
            <InfoRow icon={<MapPin className="w-4 h-4" />} label="Adresse" value={user.address} />
            <InfoRow
              icon={<MapPin className="w-4 h-4" />}
              label="Ville"
              value={[user.city, user.country].filter(Boolean).join(", ")}
            />
            <InfoRow icon={<Globe className="w-4 h-4" />} label="Pays" value={user.country} />
          </div>
        )}
      </div>

      {/* Account info */}
      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Informations du compte</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Membre depuis</p>
            <p className="font-medium text-gray-900 mt-1">
              {new Date(user.createdAt).toLocaleDateString("fr-FR", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Type de compte</p>
            <p className="font-medium text-gray-900 mt-1">
              {ROLE_LABELS[user.role] ?? user.role}
              {user.clientType ? ` · ${CLIENT_TYPE_LABELS[user.clientType] ?? user.clientType}` : ""}
            </p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-gray-50">
          <p className="text-xs text-gray-400">
            L&apos;adresse e-mail et le rôle ne peuvent pas être modifiés depuis cette interface. Contactez le support pour toute demande de modification.
          </p>
        </div>
      </div>
    </div>
  );
}
