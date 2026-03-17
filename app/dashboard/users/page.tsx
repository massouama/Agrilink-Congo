import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/permissions";
import { UserRole, AccountStatus } from "@prisma/client";
import { StatusBadge } from "@/components/status/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { Users, ShieldAlert } from "lucide-react";
import { UserActions } from "./user-actions";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Utilisateurs" };

const ROLES: { value: UserRole; label: string }[] = [
  { value: "ADMIN", label: "Administrateur" },
  { value: "BUYER", label: "Client" },
  { value: "PRODUCER", label: "Producteur" },
  { value: "TRANSPORTER", label: "Transporteur" },
];

const ACCOUNT_STATUSES: { value: AccountStatus; label: string }[] = [
  { value: "PENDING_VERIFICATION", label: "En vérification" },
  { value: "ACTIVE", label: "Actif" },
  { value: "SUSPENDED", label: "Suspendu" },
  { value: "REJECTED", label: "Rejeté" },
  { value: "DISABLED", label: "Désactivé" },
];

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Administrateur",
  BUYER: "Client",
  PRODUCER: "Producteur",
  TRANSPORTER: "Transporteur",
};

interface SearchParams {
  role?: string;
  status?: string;
  search?: string;
  page?: string;
}

async function UserListContent({ searchParams }: { searchParams: SearchParams }) {
  const session = await getServerSession(authOptions);
  if (!session || !isAdmin(session)) {
    redirect("/dashboard");
  }

  const role = searchParams.role as UserRole | undefined;
  const status = searchParams.status as AccountStatus | undefined;
  const search = searchParams.search;
  const page = parseInt(searchParams.page ?? "1");
  const limit = 20;

  const where = {
    ...(role && { role }),
    ...(status && { status }),
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { email: { contains: search, mode: "insensitive" as const } },
        { phone: { contains: search, mode: "insensitive" as const } },
        { city: { contains: search, mode: "insensitive" as const } },
      ],
    }),
  };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        city: true,
        country: true,
        createdAt: true,
        _count: {
          select: {
            buyerOrders: true,
            producerOrders: true,
            payments: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  if (users.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">Aucun utilisateur ne correspond à vos critères</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Nom</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Téléphone</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Rôle</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Statut</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Ville</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Commandes</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Inscrit le</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{user.name}</td>
                  <td className="px-4 py-3 text-gray-600">{user.email}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {user.phone ?? <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        user.role === "ADMIN"
                          ? "bg-red-50 text-red-700"
                          : user.role === "PRODUCER"
                          ? "bg-green-50 text-green-700"
                          : user.role === "TRANSPORTER"
                          ? "bg-blue-50 text-blue-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {ROLE_LABELS[user.role]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={user.status} type="account" />
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {user.city ? `${user.city}, ${user.country}` : user.country}
                  </td>
                  <td className="px-4 py-3 text-center text-gray-600">
                    {user.role === "BUYER"
                      ? user._count.buyerOrders
                      : user.role === "PRODUCER"
                      ? user._count.producerOrders
                      : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                    {formatDate(user.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {user.role !== "ADMIN" && (
                      <UserActions
                        userId={user.id}
                        currentStatus={user.status}
                        currentRole={user.role}
                        userName={user.name}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              {total} utilisateur{total > 1 ? "s" : ""} au total
            </p>
            <div className="flex gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <a
                  key={p}
                  href={`?${new URLSearchParams({ ...searchParams, page: String(p) }).toString()}`}
                  className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                    p === page
                      ? "bg-green-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {p}
                </a>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default async function UsersPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await getServerSession(authOptions);
  if (!session || !isAdmin(session)) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <ShieldAlert className="w-12 h-12 text-red-400 mb-4" />
        <h1 className="text-xl font-bold text-gray-900 mb-2">Accès refusé</h1>
        <p className="text-gray-500">Seuls les administrateurs peuvent accéder à cette page.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center">
          <Users className="w-5 h-5 text-red-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Utilisateurs</h1>
          <p className="text-sm text-gray-500">Gestion de tous les comptes utilisateurs</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <form method="GET" className="flex flex-wrap gap-3">
          <input
            type="text"
            name="search"
            defaultValue={searchParams.search}
            placeholder="Nom, email, téléphone..."
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <select
            name="role"
            defaultValue={searchParams.role ?? ""}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            <option value="">Tous les rôles</option>
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <select
            name="status"
            defaultValue={searchParams.status ?? ""}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            <option value="">Tous les statuts</option>
            {ACCOUNT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
          >
            Filtrer
          </button>
          {(searchParams.search || searchParams.role || searchParams.status) && (
            <a
              href="/dashboard/users"
              className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
            >
              Réinitialiser
            </a>
          )}
        </form>
      </div>

      <Suspense
        fallback={
          <Card>
            <CardContent className="p-8 text-center text-gray-400">
              Chargement des utilisateurs...
            </CardContent>
          </Card>
        }
      >
        <UserListContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
