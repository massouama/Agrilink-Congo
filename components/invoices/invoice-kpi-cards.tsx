import Link from "next/link";
import { formatCurrency } from "@/lib/utils";

interface KPIData {
  invoices: {
    total: number;
    paid: number;
    pending: number;
    overdue: number;
    disputed: number;
    draft: number;
  };
  amounts: {
    totalBilled: number;
    totalPaid: number;
    totalPending: number;
    totalCommission: number;
  };
  orders: {
    pending: number;
    processing: number;
    delivered: number;
    disputed: number;
  };
}

interface LedgerLine {
  label: string;
  value: number;
  href?: string;
  alert?: boolean;
}

function Ledger({ title, lines }: { title: string; lines: LedgerLine[] }) {
  return (
    <div>
      <h2 className="mb-2 text-2xl">{title}</h2>
      <ul className="divide-y divide-gray-200 border-t-2 border-ink">
        {lines.map(({ label, value, href, alert }) => {
          const row = (
            <span className="flex items-baseline justify-between py-2.5">
              <span className={href ? "underline decoration-gray-300 underline-offset-4" : ""}>{label}</span>
              <span
                className={`sign text-2xl leading-none ${
                  alert && value > 0 ? "bg-chili px-2 py-0.5 text-white" : value === 0 ? "text-gray-300" : ""
                }`}
              >
                {value}
              </span>
            </span>
          );
          return (
            <li key={label}>
              {href ? (
                <Link href={href} className="block hover:bg-sun">
                  {row}
                </Link>
              ) : (
                row
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function InvoiceKPICards({ data }: { data: KPIData }) {
  const { amounts, invoices, orders } = data;
  const paidShare = amounts.totalBilled > 0 ? (amounts.totalPaid / amounts.totalBilled) * 100 : 0;

  return (
    <div className="figures space-y-10">
      <div>
        <p className="text-gray-600">Reste à encaisser</p>
        <p className="sign text-6xl leading-none sm:text-7xl">{formatCurrency(amounts.totalPending)}</p>
        <div className="mt-5 h-3 bg-sun" role="img" aria-label={`${Math.round(paidShare)} % encaissé`}>
          <div className="h-full bg-green-700" style={{ width: `${paidShare}%` }} />
        </div>
        <dl className="mt-3 flex flex-wrap gap-x-10 gap-y-2">
          <div>
            <dt className="text-sm text-gray-600">Encaissé</dt>
            <dd className="text-lg font-semibold text-green-700">{formatCurrency(amounts.totalPaid)}</dd>
          </div>
          <div>
            <dt className="text-sm text-gray-600">Facturé</dt>
            <dd className="text-lg font-semibold">{formatCurrency(amounts.totalBilled)}</dd>
          </div>
          <div>
            <dt className="text-sm text-gray-600">Dont commission Agrilink</dt>
            <dd className="text-lg font-semibold">{formatCurrency(amounts.totalCommission)}</dd>
          </div>
        </dl>
      </div>

      <div className="grid gap-10 md:grid-cols-2">
        <Ledger
          title={`Factures (${invoices.total})`}
          lines={[
            { label: "En retard", value: invoices.overdue, href: "/dashboard/invoices/overdue", alert: true },
            { label: "Contestées", value: invoices.disputed, href: "/dashboard/invoices?status=DISPUTED", alert: true },
            { label: "En attente", value: invoices.pending, href: "/dashboard/invoices/pending" },
            { label: "Payées", value: invoices.paid, href: "/dashboard/invoices/paid" },
            { label: "Brouillons", value: invoices.draft, href: "/dashboard/invoices?status=DRAFT" },
          ]}
        />
        <Ledger
          title="Commandes"
          lines={[
            { label: "En litige", value: orders.disputed, href: "/dashboard/orders?status=DISPUTED", alert: true },
            { label: "À valider", value: orders.pending, href: "/dashboard/orders?status=PENDING" },
            { label: "En cours", value: orders.processing },
            { label: "Livrées", value: orders.delivered, href: "/dashboard/orders?status=DELIVERED" },
          ]}
        />
      </div>
    </div>
  );
}
