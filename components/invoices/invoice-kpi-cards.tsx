"use client";

import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  DollarSign,
  FileText,
  AlertCircle,
  BarChart3,
} from "lucide-react";
import Link from "next/link";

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

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: "up" | "down" | "neutral";
  urgency?: "normal" | "warning" | "danger";
  href?: string;
}

function KPICard({ title, value, subtitle, icon, urgency = "normal", href }: KPICardProps) {
  const urgencyStyles = {
    normal: "border-gray-100",
    warning: "border-yellow-200 bg-yellow-50",
    danger: "border-red-200 bg-red-50",
  };

  const content = (
    <Card className={`${urgencyStyles[urgency]} transition-all hover:shadow-md`}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm text-gray-500 font-medium mb-1">{title}</p>
            <p
              className={`text-2xl font-bold ${
                urgency === "danger"
                  ? "text-red-700"
                  : urgency === "warning"
                  ? "text-yellow-700"
                  : "text-gray-900"
              }`}
            >
              {value}
            </p>
            {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
          </div>
          <div
            className={`p-2 rounded-lg ${
              urgency === "danger"
                ? "bg-red-100"
                : urgency === "warning"
                ? "bg-yellow-100"
                : "bg-green-50"
            }`}
          >
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
}

export function InvoiceKPICards({ data }: { data: KPIData }) {
  return (
    <div className="space-y-6">
      {/* Financial KPIs */}
      <div>
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
          Montants
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="Total facturé"
            value={formatCurrency(data.amounts.totalBilled)}
            subtitle="Toutes factures"
            icon={<BarChart3 className="w-5 h-5 text-green-600" />}
          />
          <KPICard
            title="Total encaissé"
            value={formatCurrency(data.amounts.totalPaid)}
            subtitle="Paiements reçus"
            icon={<CheckCircle2 className="w-5 h-5 text-green-600" />}
          />
          <KPICard
            title="En attente"
            value={formatCurrency(data.amounts.totalPending)}
            subtitle="À encaisser"
            icon={<Clock className="w-5 h-5 text-yellow-600" />}
            urgency={data.amounts.totalPending > 0 ? "warning" : "normal"}
          />
          <KPICard
            title="Commissions"
            value={formatCurrency(data.amounts.totalCommission)}
            subtitle="Revenus plateforme"
            icon={<TrendingUp className="w-5 h-5 text-green-600" />}
          />
        </div>
      </div>

      {/* Invoice Status KPIs */}
      <div>
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
          Statuts des factures
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <KPICard
            title="Payées"
            value={data.invoices.paid}
            icon={<CheckCircle2 className="w-5 h-5 text-green-600" />}
            href="/dashboard/invoices/paid"
          />
          <KPICard
            title="En attente"
            value={data.invoices.pending}
            icon={<Clock className="w-5 h-5 text-yellow-500" />}
            urgency={data.invoices.pending > 0 ? "warning" : "normal"}
            href="/dashboard/invoices/pending"
          />
          <KPICard
            title="En retard"
            value={data.invoices.overdue}
            icon={<AlertTriangle className="w-5 h-5 text-red-500" />}
            urgency={data.invoices.overdue > 0 ? "danger" : "normal"}
            href="/dashboard/invoices/overdue"
          />
          <KPICard
            title="Contestées"
            value={data.invoices.disputed}
            icon={<AlertCircle className="w-5 h-5 text-red-500" />}
            urgency={data.invoices.disputed > 0 ? "danger" : "normal"}
          />
          <KPICard
            title="Brouillons"
            value={data.invoices.draft}
            icon={<FileText className="w-5 h-5 text-gray-400" />}
          />
          <KPICard
            title="Total"
            value={data.invoices.total}
            icon={<DollarSign className="w-5 h-5 text-green-600" />}
            href="/dashboard/invoices"
          />
        </div>
      </div>

      {/* Order Status KPIs */}
      <div>
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
          Commandes
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <KPICard
            title="À valider"
            value={data.orders.pending}
            icon={<Clock className="w-5 h-5 text-yellow-500" />}
            urgency={data.orders.pending > 0 ? "warning" : "normal"}
          />
          <KPICard
            title="En cours"
            value={data.orders.processing}
            icon={<TrendingUp className="w-5 h-5 text-blue-500" />}
          />
          <KPICard
            title="Livrées"
            value={data.orders.delivered}
            icon={<CheckCircle2 className="w-5 h-5 text-green-600" />}
          />
          <KPICard
            title="Litiges"
            value={data.orders.disputed}
            icon={<AlertTriangle className="w-5 h-5 text-red-500" />}
            urgency={data.orders.disputed > 0 ? "danger" : "normal"}
          />
        </div>
      </div>
    </div>
  );
}
