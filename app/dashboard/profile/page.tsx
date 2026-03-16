import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { ProfileEditForm } from "./profile-edit-form";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Globe,
  CheckCircle,
  Clock,
  AlertTriangle,
  ShieldOff,
  BadgeCheck,
} from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mon profil" };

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

const STATUS_CONFIG: Record<string, { label: string; cls: string; icon: React.ReactNode }> = {
  ACTIVE: {
    label: "Compte vérifié et actif",
    cls: "bg-green-50 text-green-700 border-green-200",
    icon: <CheckCircle className="w-4 h-4" />,
  },
  PENDING_VERIFICATION: {
    label: "En attente de vérification",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
    icon: <Clock className="w-4 h-4" />,
  },
  SUSPENDED: {
    label: "Compte suspendu",
    cls: "bg-red-50 text-red-700 border-red-200",
    icon: <ShieldOff className="w-4 h-4" />,
  },
  REJECTED: {
    label: "Compte rejeté",
    cls: "bg-red-50 text-red-700 border-red-200",
    icon: <AlertTriangle className="w-4 h-4" />,
  },
  DISABLED: {
    label: "Compte désactivé",
    cls: "bg-gray-100 text-gray-600 border-gray-200",
    icon: <ShieldOff className="w-4 h-4" />,
  },
};

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string | null;
}) {
  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-50 last:border-0">
      <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center flex-shrink-0 mt-0.5 text-gray-400">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-sm font-medium text-gray-900 mt-0.5 break-words">
          {value || <span className="text-gray-400 italic font-normal">Non renseigné</span>}
        </p>
      </div>
    </div>
  );
}

export default async function ProfilePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/auth/login");

  // Admin shouldn't access this page
  if (session.user.role === "ADMIN") redirect("/dashboard");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      clientType: true,
      status: true,
      address: true,
      city: true,
      country: true,
      createdAt: true,
    },
  });

  if (!user) redirect("/auth/login");

  const statusCfg = STATUS_CONFIG[user.status] ?? STATUS_CONFIG["PENDING_VERIFICATION"];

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

      {/* Identity card */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        {/* Top: avatar + name + edit button */}
        <div className="p-6 flex items-start gap-5 border-b border-gray-50">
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
        </div>

        {/* Verification status */}
        <div className="px-6 py-4 border-b border-gray-50">
          <p className="text-xs text-gray-400 uppercase tracking-wide font-medium mb-2">Statut du compte</p>
          <div className="flex items-center gap-3 flex-wrap">
            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm font-medium ${statusCfg.cls}`}>
              {statusCfg.icon}
              {statusCfg.label}
            </div>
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

        {/* Info fields */}
        <div className="px-6 py-2">
          <InfoRow icon={<Mail className="w-4 h-4" />} label="Adresse e-mail" value={user.email} />
          <InfoRow icon={<Phone className="w-4 h-4" />} label="Téléphone" value={user.phone} />
          <InfoRow icon={<MapPin className="w-4 h-4" />} label="Adresse" value={user.address} />
          <InfoRow
            icon={<MapPin className="w-4 h-4" />}
            label="Ville"
            value={user.city}
          />
          <InfoRow icon={<Globe className="w-4 h-4" />} label="Pays" value={user.country} />
        </div>

        {/* Edit form (client component) */}
        <div className="px-6 pb-6 pt-3 border-t border-gray-50">
          <ProfileEditForm
            initial={{
              name: user.name,
              phone: user.phone,
              address: user.address,
              city: user.city,
              country: user.country,
            }}
          />
        </div>
      </div>

      {/* Account info */}
      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Informations du compte</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Membre depuis</p>
            <p className="font-medium text-gray-900 mt-1">
              {user.createdAt.toLocaleDateString("fr-FR", {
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
              {user.clientType
                ? ` · ${CLIENT_TYPE_LABELS[user.clientType] ?? user.clientType}`
                : ""}
            </p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-gray-50">
          <p className="text-xs text-gray-400">
            L&apos;adresse e-mail et le rôle ne peuvent pas être modifiés depuis cette interface.
            Contactez le support pour toute demande de modification.
          </p>
        </div>
      </div>
    </div>
  );
}
