import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildInvoiceFilters } from "@/lib/permissions";
import { InvoiceStatus } from "@prisma/client";
import { InvoiceTable } from "@/components/invoices/invoice-table";
import { InvoiceFilters } from "@/components/invoices/invoice-filters";
import { Card, CardContent } from "@/components/ui/card";
import { FileText } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Factures" };

interface SearchParams {
  status?: string;
  search?: string;
  from?: string;
  to?: string;
  page?: string;
  sortBy?: string;
  sortOrder?: string;
}

async function InvoiceListContent({ searchParams }: { searchParams: SearchParams }) {
  const session = await getServerSession(authOptions);
  if (!session) return null;

  const roleFilter = buildInvoiceFilters(session);
  const status = searchParams.status as InvoiceStatus | undefined;
  const search = searchParams.search;
  const from = searchParams.from;
  const to = searchParams.to;
  const page = parseInt(searchParams.page ?? "1");
  const limit = 20;
  const sortBy = searchParams.sortBy ?? "issuedAt";
  const sortOrder = (searchParams.sortOrder ?? "desc") as "asc" | "desc";

  const validSortFields: Record<string, string> = {
    issuedAt: "issuedAt",
    dueAt: "dueAt",
    totalAmount: "totalAmount",
    status: "status",
    invoiceNumber: "invoiceNumber",
  };

  const where: Record<string, unknown> = {
    ...roleFilter,
    ...(status && { status }),
    ...(search && {
      OR: [
        { invoiceNumber: { contains: search, mode: "insensitive" } },
        { buyer: { name: { contains: search, mode: "insensitive" } } },
        { producer: { name: { contains: search, mode: "insensitive" } } },
      ],
    }),
    ...(from || to
      ? {
          issuedAt: {
            ...(from && { gte: new Date(from) }),
            ...(to && { lte: new Date(to) }),
          },
        }
      : {}),
  };

  const orderBy = { [validSortFields[sortBy] ?? "issuedAt"]: sortOrder };

  const [invoices, total] = await Promise.all([
    prisma.invoice.findMany({
      where,
      include: {
        buyer: { select: { id: true, name: true, email: true } },
        producer: { select: { id: true, name: true, email: true } },
        order: { select: { orderNumber: true } },
        payments: { select: { id: true, amount: true, status: true } },
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.invoice.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return (
    <Card>
      <CardContent className="p-0">
        <InvoiceTable
          invoices={invoices as any}
          sortBy={sortBy}
          sortOrder={sortOrder}
          emptyMessage="Aucune facture ne correspond à vos critères"
        />

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              {total} facture{total > 1 ? "s" : ""} au total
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

export default function InvoicesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center">
          <FileText className="w-5 h-5 text-green-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Toutes les factures</h1>
          <p className="text-sm text-gray-500">Gestion et suivi de vos factures</p>
        </div>
      </div>

      <Suspense fallback={<div />}>
        <InvoiceFilters />
      </Suspense>

      <Suspense
        fallback={
          <Card>
            <CardContent className="p-8 text-center text-gray-400">
              Chargement des factures...
            </CardContent>
          </Card>
        }
      >
        <InvoiceListContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
