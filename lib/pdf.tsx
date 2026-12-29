import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

// Status labels
const INVOICE_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Brouillon",
  ISSUED: "Émise",
  PENDING_PAYMENT: "En attente de paiement",
  PARTIALLY_PAID: "Partiellement payée",
  PAID: "Payée",
  OVERDUE: "En retard",
  CANCELLED: "Annulée",
  DISPUTED: "Contestée",
  REFUNDED: "Remboursée",
};

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 10,
    paddingTop: 40,
    paddingBottom: 60,
    paddingHorizontal: 50,
    color: "#1a1a1a",
    backgroundColor: "#ffffff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 30,
    paddingBottom: 20,
    borderBottom: "2px solid #16a34a",
  },
  brandSection: {
    flexDirection: "column",
  },
  brandName: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    color: "#16a34a",
    marginBottom: 4,
  },
  brandTagline: {
    fontSize: 9,
    color: "#6b7280",
  },
  invoiceMeta: {
    alignItems: "flex-end",
  },
  invoiceTitle: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    color: "#1a1a1a",
    marginBottom: 6,
  },
  invoiceNumber: {
    fontSize: 11,
    color: "#16a34a",
    fontFamily: "Helvetica-Bold",
    marginBottom: 4,
  },
  invoiceDate: {
    fontSize: 9,
    color: "#6b7280",
    marginBottom: 2,
  },
  statusBadge: {
    marginTop: 6,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 4,
    backgroundColor: "#dcfce7",
  },
  statusText: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#15803d",
  },
  partiesSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
    gap: 20,
  },
  partyBox: {
    flex: 1,
    backgroundColor: "#f9fafb",
    padding: 12,
    borderRadius: 4,
    borderLeft: "3px solid #16a34a",
  },
  partyLabel: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#6b7280",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  partyName: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#1a1a1a",
    marginBottom: 3,
  },
  partyDetail: {
    fontSize: 9,
    color: "#4b5563",
    marginBottom: 2,
  },
  tableSection: {
    marginBottom: 20,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#16a34a",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 4,
    marginBottom: 2,
  },
  tableHeaderText: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
    color: "#ffffff",
    textTransform: "uppercase",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottom: "1px solid #e5e7eb",
  },
  tableRowAlt: {
    backgroundColor: "#f9fafb",
  },
  col1: { flex: 3 },
  col2: { flex: 1, textAlign: "center" },
  col3: { flex: 1, textAlign: "right" },
  col4: { flex: 1, textAlign: "right" },
  cellText: {
    fontSize: 9,
    color: "#374151",
  },
  totalsSection: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: 24,
  },
  totalsBox: {
    width: 220,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 5,
    borderBottom: "1px solid #e5e7eb",
  },
  totalLabel: {
    fontSize: 9,
    color: "#6b7280",
  },
  totalValue: {
    fontSize: 9,
    color: "#1a1a1a",
    fontFamily: "Helvetica-Bold",
  },
  grandTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    backgroundColor: "#f0fdf4",
    paddingHorizontal: 10,
    borderRadius: 4,
    marginTop: 4,
  },
  grandTotalLabel: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#15803d",
  },
  grandTotalValue: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#15803d",
  },
  paidSection: {
    marginBottom: 20,
    padding: 12,
    backgroundColor: "#f0fdf4",
    borderRadius: 4,
    borderLeft: "4px solid #16a34a",
  },
  paidTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#15803d",
    marginBottom: 4,
  },
  paidText: {
    fontSize: 9,
    color: "#166534",
  },
  notesSection: {
    marginBottom: 20,
    padding: 12,
    backgroundColor: "#fffbeb",
    borderRadius: 4,
    borderLeft: "4px solid #f59e0b",
  },
  notesTitle: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#92400e",
    marginBottom: 4,
  },
  notesText: {
    fontSize: 9,
    color: "#78350f",
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 50,
    right: 50,
    borderTop: "1px solid #e5e7eb",
    paddingTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  footerText: {
    fontSize: 8,
    color: "#9ca3af",
  },
  orderRef: {
    marginBottom: 16,
    padding: 10,
    backgroundColor: "#f3f4f6",
    borderRadius: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  orderRefLabel: {
    fontSize: 9,
    color: "#6b7280",
    fontFamily: "Helvetica-Bold",
  },
  orderRefValue: {
    fontSize: 9,
    color: "#1a1a1a",
  },
});

function formatAmount(amount: number | string | { toString(): string }, currency = "XAF"): string {
  const num = Number(amount.toString());
  return `${num.toLocaleString("fr-FR")} ${currency}`;
}

function fmtDate(date: Date | string): string {
  return format(new Date(date), "dd MMMM yyyy", { locale: fr });
}

interface InvoiceData {
  id: string;
  invoiceNumber: string;
  status: string;
  issuedAt: Date | string;
  dueAt: Date | string;
  currency: string;
  subtotalAmount: number | string | { toString(): string };
  deliveryAmount: number | string | { toString(): string };
  platformCommissionAmount: number | string | { toString(): string };
  taxAmount: number | string | { toString(): string };
  totalAmount: number | string | { toString(): string };
  paidAmount: number | string | { toString(): string };
  notes?: string | null;
  buyer: {
    name: string;
    email: string;
    phone?: string | null;
    address?: string | null;
    city?: string | null;
    country?: string | null;
  };
  producer: {
    name: string;
    email: string;
    phone?: string | null;
    address?: string | null;
    city?: string | null;
    country?: string | null;
  };
  order: {
    orderNumber: string;
    items: Array<{
      quantity: number;
      unitPrice: number | string | { toString(): string };
      total: number | string | { toString(): string };
      product: { name: string; unit: string };
    }>;
  };
}

export function InvoicePDFDocument({ invoice }: { invoice: InvoiceData }) {
  const isPaid = invoice.status === "PAID";
  const isOverdue = invoice.status === "OVERDUE";
  const statusLabel = INVOICE_STATUS_LABELS[invoice.status] ?? invoice.status;
  const paidNum = Number(invoice.paidAmount);
  const totalNum = Number(invoice.totalAmount);
  const remaining = totalNum - paidNum;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.brandSection}>
            <Text style={styles.brandName}>🌿 AGRILINK CONGO</Text>
            <Text style={styles.brandTagline}>Plateforme agricole digitale du Congo</Text>
            <Text style={[styles.brandTagline, { marginTop: 2 }]}>contact@agrilink.cg | +242 06 000 0000</Text>
          </View>
          <View style={styles.invoiceMeta}>
            <Text style={styles.invoiceTitle}>FACTURE</Text>
            <Text style={styles.invoiceNumber}>{invoice.invoiceNumber}</Text>
            <Text style={styles.invoiceDate}>Émise le: {fmtDate(invoice.issuedAt)}</Text>
            <Text style={styles.invoiceDate}>Échéance: {fmtDate(invoice.dueAt)}</Text>
            <View
              style={[
                styles.statusBadge,
                isPaid
                  ? { backgroundColor: "#dcfce7" }
                  : isOverdue
                  ? { backgroundColor: "#fee2e2" }
                  : { backgroundColor: "#fef9c3" },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  isPaid
                    ? { color: "#15803d" }
                    : isOverdue
                    ? { color: "#b91c1c" }
                    : { color: "#a16207" },
                ]}
              >
                {statusLabel}
              </Text>
            </View>
          </View>
        </View>

        {/* Order reference */}
        <View style={styles.orderRef}>
          <Text style={styles.orderRefLabel}>Réf. commande:</Text>
          <Text style={styles.orderRefValue}>{invoice.order.orderNumber}</Text>
        </View>

        {/* Parties */}
        <View style={styles.partiesSection}>
          <View style={styles.partyBox}>
            <Text style={styles.partyLabel}>Vendeur / Producteur</Text>
            <Text style={styles.partyName}>{invoice.producer.name}</Text>
            <Text style={styles.partyDetail}>{invoice.producer.email}</Text>
            {invoice.producer.phone && (
              <Text style={styles.partyDetail}>{invoice.producer.phone}</Text>
            )}
            {invoice.producer.address && (
              <Text style={styles.partyDetail}>{invoice.producer.address}</Text>
            )}
            {invoice.producer.city && (
              <Text style={styles.partyDetail}>
                {invoice.producer.city}, {invoice.producer.country ?? "Congo"}
              </Text>
            )}
          </View>

          <View style={[styles.partyBox, { borderLeft: "3px solid #3b82f6" }]}>
            <Text style={styles.partyLabel}>Client</Text>
            <Text style={styles.partyName}>{invoice.buyer.name}</Text>
            <Text style={styles.partyDetail}>{invoice.buyer.email}</Text>
            {invoice.buyer.phone && (
              <Text style={styles.partyDetail}>{invoice.buyer.phone}</Text>
            )}
            {invoice.buyer.address && (
              <Text style={styles.partyDetail}>{invoice.buyer.address}</Text>
            )}
            {invoice.buyer.city && (
              <Text style={styles.partyDetail}>
                {invoice.buyer.city}, {invoice.buyer.country ?? "Congo"}
              </Text>
            )}
          </View>
        </View>

        {/* Items table */}
        <View style={styles.tableSection}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.col1]}>Description</Text>
            <Text style={[styles.tableHeaderText, styles.col2]}>Qté</Text>
            <Text style={[styles.tableHeaderText, styles.col3]}>Prix unit.</Text>
            <Text style={[styles.tableHeaderText, styles.col4]}>Total</Text>
          </View>

          {invoice.order.items.map((item, idx) => (
            <View key={idx} style={[styles.tableRow, idx % 2 === 1 ? styles.tableRowAlt : {}]}>
              <View style={styles.col1}>
                <Text style={styles.cellText}>{item.product.name}</Text>
                <Text style={[styles.cellText, { color: "#9ca3af", fontSize: 8 }]}>
                  Unité: {item.product.unit}
                </Text>
              </View>
              <Text style={[styles.cellText, styles.col2]}>{item.quantity}</Text>
              <Text style={[styles.cellText, styles.col3]}>
                {formatAmount(item.unitPrice, invoice.currency)}
              </Text>
              <Text style={[styles.cellText, styles.col4]}>
                {formatAmount(item.total, invoice.currency)}
              </Text>
            </View>
          ))}
        </View>

        {/* Totals */}
        <View style={styles.totalsSection}>
          <View style={styles.totalsBox}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Sous-total HT</Text>
              <Text style={styles.totalValue}>
                {formatAmount(invoice.subtotalAmount, invoice.currency)}
              </Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Frais de livraison</Text>
              <Text style={styles.totalValue}>
                {formatAmount(invoice.deliveryAmount, invoice.currency)}
              </Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Commission plateforme (5%)</Text>
              <Text style={styles.totalValue}>
                {formatAmount(invoice.platformCommissionAmount, invoice.currency)}
              </Text>
            </View>
            {Number(invoice.taxAmount) > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>TVA</Text>
                <Text style={styles.totalValue}>
                  {formatAmount(invoice.taxAmount, invoice.currency)}
                </Text>
              </View>
            )}
            <View style={styles.grandTotalRow}>
              <Text style={styles.grandTotalLabel}>TOTAL</Text>
              <Text style={styles.grandTotalValue}>
                {formatAmount(invoice.totalAmount, invoice.currency)}
              </Text>
            </View>
          </View>
        </View>

        {/* Payment status */}
        {paidNum > 0 && (
          <View style={styles.paidSection}>
            <Text style={styles.paidTitle}>
              {isPaid ? "✓ Facture intégralement payée" : "⏳ Paiement partiel enregistré"}
            </Text>
            <Text style={styles.paidText}>
              Montant payé: {formatAmount(invoice.paidAmount, invoice.currency)}
            </Text>
            {!isPaid && (
              <Text style={styles.paidText}>
                Reste à payer: {formatAmount(remaining, invoice.currency)}
              </Text>
            )}
          </View>
        )}

        {/* Notes */}
        {invoice.notes && (
          <View style={styles.notesSection}>
            <Text style={styles.notesTitle}>Notes</Text>
            <Text style={styles.notesText}>{invoice.notes}</Text>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>
            Agrilink Congo — {invoice.invoiceNumber}
          </Text>
          <Text style={styles.footerText}>
            Document généré le {format(new Date(), "dd/MM/yyyy", { locale: fr })}
          </Text>
          <Text style={styles.footerText} render={({ pageNumber, totalPages }) =>
            `Page ${pageNumber} / ${totalPages}`
          } />
        </View>
      </Page>
    </Document>
  );
}
