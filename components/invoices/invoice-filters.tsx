"use client";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Search, X, SlidersHorizontal } from "lucide-react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useCallback } from "react";

const INVOICE_STATUSES = [
  { value: "", label: "Tous les statuts" },
  { value: "DRAFT", label: "Brouillon" },
  { value: "ISSUED", label: "Émise" },
  { value: "PENDING_PAYMENT", label: "En attente de paiement" },
  { value: "PARTIALLY_PAID", label: "Partiellement payée" },
  { value: "PAID", label: "Payée" },
  { value: "OVERDUE", label: "En retard" },
  { value: "CANCELLED", label: "Annulée" },
  { value: "DISPUTED", label: "Contestée" },
  { value: "REFUNDED", label: "Remboursée" },
];

export function InvoiceFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [from, setFrom] = useState(searchParams.get("from") ?? "");
  const [to, setTo] = useState(searchParams.get("to") ?? "");

  const applyFilters = useCallback(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    params.set("page", "1");
    router.push(`${pathname}?${params.toString()}`);
  }, [search, status, from, to, router, pathname]);

  const clearFilters = useCallback(() => {
    setSearch("");
    setStatus("");
    setFrom("");
    setTo("");
    router.push(pathname);
  }, [router, pathname]);

  const hasFilters = search || status || from || to;

  return (
    <div className="bg-white border border-gray-100 rounded-lg p-4 shadow-sm">
      <div className="flex items-center gap-2 mb-3">
        <SlidersHorizontal className="w-4 h-4 text-gray-500" />
        <span className="text-sm font-medium text-gray-700">Filtres</span>
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="ml-auto text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1"
          >
            <X className="w-3 h-3" />
            Effacer
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="N° facture, nom..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applyFilters()}
            className="pl-8"
          />
        </div>

        {/* Status filter */}
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          {INVOICE_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>

        {/* Date from */}
        <Input
          type="date"
          placeholder="Date de début"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          title="Date de début"
        />

        {/* Date to */}
        <Input
          type="date"
          placeholder="Date de fin"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          title="Date de fin"
        />
      </div>

      <div className="mt-3 flex justify-end">
        <Button size="sm" onClick={applyFilters}>
          <Search className="w-3.5 h-3.5" />
          Rechercher
        </Button>
      </div>
    </div>
  );
}
