import { Badge } from "@/components/ui/badge";
import type { VariantProps } from "class-variance-authority";

// ─── Invoice Status ───────────────────────────────────────────────────────────

const INVOICE_STATUS_CONFIG: Record<
  string,
  { label: string; variant: "success" | "warning" | "danger" | "default" | "purple" | "indigo" | "info" | "orange" }
> = {
  DRAFT: { label: "Brouillon", variant: "default" },
  ISSUED: { label: "Émise", variant: "info" },
  PENDING_PAYMENT: { label: "En attente", variant: "warning" },
  PARTIALLY_PAID: { label: "Partiellement payée", variant: "indigo" },
  PAID: { label: "Payée", variant: "success" },
  OVERDUE: { label: "En retard", variant: "danger" },
  CANCELLED: { label: "Annulée", variant: "default" },
  DISPUTED: { label: "Contestée", variant: "danger" },
  REFUNDED: { label: "Remboursée", variant: "purple" },
};

// ─── Order Status ─────────────────────────────────────────────────────────────

const ORDER_STATUS_CONFIG: Record<
  string,
  { label: string; variant: "success" | "warning" | "danger" | "default" | "purple" | "indigo" | "info" | "orange" }
> = {
  DRAFT: { label: "Brouillon", variant: "default" },
  PENDING: { label: "En attente", variant: "warning" },
  CONFIRMED: { label: "Confirmée", variant: "info" },
  PROCESSING: { label: "En traitement", variant: "orange" },
  READY_FOR_PICKUP: { label: "Prête", variant: "indigo" },
  ASSIGNED: { label: "Assignée", variant: "indigo" },
  IN_PICKUP: { label: "En collecte", variant: "info" },
  IN_TRANSIT: { label: "En transit", variant: "info" },
  DELIVERED: { label: "Livrée", variant: "success" },
  CANCELLED: { label: "Annulée", variant: "default" },
  FAILED: { label: "Échouée", variant: "danger" },
  DISPUTED: { label: "Contestée", variant: "danger" },
  REFUNDED: { label: "Remboursée", variant: "purple" },
};

// ─── Delivery Status ──────────────────────────────────────────────────────────

const DELIVERY_STATUS_CONFIG: Record<
  string,
  { label: string; variant: "success" | "warning" | "danger" | "default" | "purple" | "indigo" | "info" | "orange" }
> = {
  UNASSIGNED: { label: "Non assignée", variant: "default" },
  ASSIGNED: { label: "Assignée", variant: "warning" },
  ACCEPTED: { label: "Acceptée", variant: "info" },
  PICKUP_IN_PROGRESS: { label: "Collecte en cours", variant: "orange" },
  COLLECTED: { label: "Collectée", variant: "indigo" },
  ON_ROUTE: { label: "En route", variant: "info" },
  DELIVERED: { label: "Livrée", variant: "success" },
  FAILED: { label: "Échouée", variant: "danger" },
  CANCELLED: { label: "Annulée", variant: "default" },
};

// ─── Payment Status ───────────────────────────────────────────────────────────

const PAYMENT_STATUS_CONFIG: Record<
  string,
  { label: string; variant: "success" | "warning" | "danger" | "default" | "purple" | "indigo" | "info" | "orange" }
> = {
  INITIATED: { label: "Initié", variant: "default" },
  PENDING: { label: "En attente", variant: "warning" },
  AUTHORIZED: { label: "Autorisé", variant: "info" },
  PAID: { label: "Payé", variant: "success" },
  FAILED: { label: "Échoué", variant: "danger" },
  CANCELLED: { label: "Annulé", variant: "default" },
  REFUNDED: { label: "Remboursé", variant: "purple" },
  PARTIALLY_REFUNDED: { label: "Partiellement remboursé", variant: "indigo" },
};

// ─── Account Status ───────────────────────────────────────────────────────────

const ACCOUNT_STATUS_CONFIG: Record<
  string,
  { label: string; variant: "success" | "warning" | "danger" | "default" | "purple" | "indigo" | "info" | "orange" }
> = {
  PENDING_VERIFICATION: { label: "En vérification", variant: "warning" },
  ACTIVE: { label: "Actif", variant: "success" },
  SUSPENDED: { label: "Suspendu", variant: "danger" },
  REJECTED: { label: "Rejeté", variant: "danger" },
  DISABLED: { label: "Désactivé", variant: "default" },
};

// ─── Generic Status Badge ─────────────────────────────────────────────────────

type StatusType = "invoice" | "order" | "delivery" | "payment" | "account";

const CONFIG_MAP: Record<StatusType, Record<string, { label: string; variant: any }>> = {
  invoice: INVOICE_STATUS_CONFIG,
  order: ORDER_STATUS_CONFIG,
  delivery: DELIVERY_STATUS_CONFIG,
  payment: PAYMENT_STATUS_CONFIG,
  account: ACCOUNT_STATUS_CONFIG,
};

interface StatusBadgeProps {
  status: string;
  type: StatusType;
  className?: string;
}

export function StatusBadge({ status, type, className }: StatusBadgeProps) {
  const config = CONFIG_MAP[type];
  const statusConfig = config[status] ?? { label: status, variant: "default" as const };

  return (
    <Badge variant={statusConfig.variant} className={className}>
      {statusConfig.label}
    </Badge>
  );
}

// Export individual label getters
export function getInvoiceStatusLabel(status: string): string {
  return INVOICE_STATUS_CONFIG[status]?.label ?? status;
}

export function getOrderStatusLabel(status: string): string {
  return ORDER_STATUS_CONFIG[status]?.label ?? status;
}

export function getDeliveryStatusLabel(status: string): string {
  return DELIVERY_STATUS_CONFIG[status]?.label ?? status;
}

export function getPaymentStatusLabel(status: string): string {
  return PAYMENT_STATUS_CONFIG[status]?.label ?? status;
}
