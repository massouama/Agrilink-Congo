"use client";

import { StatusBadge } from "@/components/status/status-badge";
import { formatCurrency, formatDate, isOverdue } from "@/lib/utils";
import { AlertTriangle, Eye, Download, ChevronUp, ChevronDown } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface Invoice {
  id: string;
  invoiceNumber: string;
  status: string;
  issuedAt: Date | string;
  dueAt: Date | string;
  totalAmount: number | string;
  paidAmount: number | string;
  currency: string;
  buyer: { name: string; email: string };
  producer: { name: string; email: string };
  order: { orderNumber: string };
}

interface InvoiceTableProps {
  invoices: Invoice[];
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  onSort?: (field: string) => void;
  showBuyer?: boolean;
  showProducer?: boolean;
  emptyMessage?: string;
}

function SortIcon({ field, sortBy, sortOrder }: { field: string; sortBy?: string; sortOrder?: string }) {
  if (sortBy !== field) return <ChevronUp className="w-3 h-3 text-gray-300" />;
  return sortOrder === "asc" ? (
    <ChevronUp className="w-3 h-3 text-green-600" />
  ) : (
    <ChevronDown className="w-3 h-3 text-green-600" />
  );
}

export function InvoiceTable({
  invoices,
  sortBy,
  sortOrder,
  onSort,
  showBuyer = true,
  showProducer = true,
  emptyMessage = "Aucune facture trouvée",
}: InvoiceTableProps) {
  if (invoices.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p className="text-base">{emptyMessage}</p>
      </div>
    );
  }

  const headerCell = (label: string, field?: string) => (
    <th
      className={`px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider ${
        field && onSort ? "cursor-pointer hover:text-gray-700 select-none" : ""
      }`}
      onClick={() => field && onSort && onSort(field)}
    >
      <div className="flex items-center gap-1">
        {label}
        {field && <SortIcon field={field} sortBy={sortBy} sortOrder={sortOrder} />}
      </div>
    </th>
  );

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100 bg-gray-50">
            {headerCell("N° Facture", "invoiceNumber")}
            {headerCell("Commande")}
            {showBuyer && headerCell("Acheteur")}
            {showProducer && headerCell("Producteur")}
            {headerCell("Date", "issuedAt")}
            {headerCell("Échéance", "dueAt")}
            {headerCell("Montant", "totalAmount")}
            {headerCell("Statut", "status")}
            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {invoices.map((invoice) => {
            const overdueWarning =
              invoice.status === "OVERDUE" ||
              (invoice.status === "PENDING_PAYMENT" && isOverdue(invoice.dueAt));
            const remaining = Number(invoice.totalAmount) - Number(invoice.paidAmount);

            return (
              <tr
                key={invoice.id}
                className={`hover:bg-gray-50 transition-colors ${
                  overdueWarning ? "bg-red-50/30" : ""
                }`}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {overdueWarning && (
                      <AlertTriangle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                    )}
                    <span className="font-mono text-sm font-medium text-gray-900">
                      {invoice.invoiceNumber}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-600 font-mono text-xs">
                  {invoice.order.orderNumber}
                </td>
                {showBuyer && (
                  <td className="px-4 py-3">
                    <div>
                      <div className="font-medium text-gray-900">{invoice.buyer.name}</div>
                      <div className="text-xs text-gray-400">{invoice.buyer.email}</div>
                    </div>
                  </td>
                )}
                {showProducer && (
                  <td className="px-4 py-3">
                    <div>
                      <div className="font-medium text-gray-900">{invoice.producer.name}</div>
                      <div className="text-xs text-gray-400">{invoice.producer.email}</div>
                    </div>
                  </td>
                )}
                <td className="px-4 py-3 text-gray-600 text-xs whitespace-nowrap">
                  {formatDate(invoice.issuedAt)}
                </td>
                <td
                  className={`px-4 py-3 text-xs whitespace-nowrap font-medium ${
                    overdueWarning ? "text-red-600" : "text-gray-600"
                  }`}
                >
                  {formatDate(invoice.dueAt)}
                </td>
                <td className="px-4 py-3">
                  <div className="font-semibold text-gray-900">
                    {formatCurrency(invoice.totalAmount, invoice.currency)}
                  </div>
                  {remaining > 0 && remaining < Number(invoice.totalAmount) && (
                    <div className="text-xs text-gray-400">
                      Reste: {formatCurrency(remaining, invoice.currency)}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={invoice.status} type="invoice" />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/dashboard/invoices/${invoice.id}`}>
                      <Button variant="ghost" size="icon" title="Voir le détail">
                        <Eye className="w-4 h-4" />
                      </Button>
                    </Link>
                    <a href={`/api/invoices/${invoice.id}/pdf`} target="_blank" rel="noreferrer">
                      <Button variant="ghost" size="icon" title="Télécharger PDF">
                        <Download className="w-4 h-4" />
                      </Button>
                    </a>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
