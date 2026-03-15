import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildInvoiceFilters, buildOrderFilters } from "@/lib/permissions";
import { InvoiceStatus, OrderStatus } from "@prisma/client";

// GET /api/dashboard/stats - Dashboard KPIs
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const invoiceFilter = buildInvoiceFilters(session);
  const orderFilter = buildOrderFilters(session);

  const [
    // Invoice counts
    totalInvoices,
    paidInvoices,
    pendingInvoices,
    overdueInvoices,
    disputedInvoices,
    draftInvoices,

    // Invoice amounts
    invoiceAmounts,

    // Order counts
    pendingOrders,
    processingOrders,
    deliveredOrders,
    disputedOrders,

    // Recent invoices
    recentInvoices,

    // Overdue invoices needing action
    actionRequired,
  ] = await Promise.all([
    // Counts
    prisma.invoice.count({ where: invoiceFilter }),
    prisma.invoice.count({ where: { ...invoiceFilter, status: InvoiceStatus.PAID } }),
    prisma.invoice.count({ where: { ...invoiceFilter, status: InvoiceStatus.PENDING_PAYMENT } }),
    prisma.invoice.count({ where: { ...invoiceFilter, status: InvoiceStatus.OVERDUE } }),
    prisma.invoice.count({ where: { ...invoiceFilter, status: InvoiceStatus.DISPUTED } }),
    prisma.invoice.count({ where: { ...invoiceFilter, status: InvoiceStatus.DRAFT } }),

    // Aggregate amounts
    prisma.invoice.aggregate({
      where: invoiceFilter,
      _sum: {
        totalAmount: true,
        paidAmount: true,
        platformCommissionAmount: true,
      },
    }),

    // Order counts
    prisma.order.count({ where: { ...orderFilter, status: OrderStatus.PENDING } }),
    prisma.order.count({
      where: {
        ...orderFilter,
        status: { in: [OrderStatus.PROCESSING, OrderStatus.IN_TRANSIT, OrderStatus.IN_PICKUP] },
      },
    }),
    prisma.order.count({ where: { ...orderFilter, status: OrderStatus.DELIVERED } }),
    prisma.order.count({ where: { ...orderFilter, status: OrderStatus.DISPUTED } }),

    // Recent invoices
    prisma.invoice.findMany({
      where: invoiceFilter,
      include: {
        buyer: { select: { name: true } },
        producer: { select: { name: true } },
        order: { select: { orderNumber: true } },
      },
      orderBy: { issuedAt: "desc" },
      take: 5,
    }),

    // Action required (overdue + disputed)
    prisma.invoice.findMany({
      where: {
        ...invoiceFilter,
        status: { in: [InvoiceStatus.OVERDUE, InvoiceStatus.DISPUTED] },
      },
      include: {
        buyer: { select: { name: true } },
        order: { select: { orderNumber: true } },
      },
      orderBy: { dueAt: "asc" },
      take: 5,
    }),
  ]);

  const totalBilled = Number(invoiceAmounts._sum.totalAmount ?? 0);
  const totalPaid = Number(invoiceAmounts._sum.paidAmount ?? 0);
  const totalCommission = Number(invoiceAmounts._sum.platformCommissionAmount ?? 0);
  const totalPending = totalBilled - totalPaid;

  return NextResponse.json({
    invoices: {
      total: totalInvoices,
      paid: paidInvoices,
      pending: pendingInvoices,
      overdue: overdueInvoices,
      disputed: disputedInvoices,
      draft: draftInvoices,
    },
    amounts: {
      totalBilled,
      totalPaid,
      totalPending,
      totalCommission,
    },
    orders: {
      pending: pendingOrders,
      processing: processingOrders,
      delivered: deliveredOrders,
      disputed: disputedOrders,
    },
    recentInvoices,
    actionRequired,
  });
}
