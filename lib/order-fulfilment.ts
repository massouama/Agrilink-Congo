import { type DeliveryStatus, EntityType, type OrderStatus, type Prisma } from "@prisma/client";
import { addDays } from "date-fns";
import { generateInvoiceNumber } from "@/lib/utils";

type Tx = Prisma.TransactionClient;

const INVOICE_DUE_DAYS = 30;
const INVOICED_FROM: OrderStatus[] = ["CONFIRMED", "PROCESSING", "READY_FOR_PICKUP"];

/** The order follows the transporter: these delivery steps move the order too. */
const ORDER_STATUS_BY_DELIVERY: Partial<Record<DeliveryStatus, OrderStatus>> = {
  ASSIGNED: "ASSIGNED",
  PICKUP_IN_PROGRESS: "IN_PICKUP",
  ON_ROUTE: "IN_TRANSIT",
  DELIVERED: "DELIVERED",
  FAILED: "FAILED",
};
const SHIPPING_STATUSES: OrderStatus[] = [
  "READY_FOR_PICKUP",
  "ASSIGNED",
  "IN_PICKUP",
  "IN_TRANSIT",
];

function deliveryAddressFromNotes(notes: string | null): string | null {
  try {
    const { delivery } = JSON.parse(notes ?? "{}");
    return [delivery?.address, delivery?.city].filter(Boolean).join(", ") || null;
  } catch {
    return null;
  }
}

/** Puts the goods reserved by an order back on sale. */
export async function restoreStock(tx: Tx, orderId: string) {
  const items = await tx.orderItem.findMany({
    where: { orderId },
    select: { productId: true, quantity: true },
    orderBy: { productId: "asc" },
  });
  for (const { productId, quantity } of items) {
    await tx.product.update({
      where: { id: productId },
      data: { stock: { increment: quantity } },
    });
  }
}

/** Issues the invoice on confirmation, opens the delivery once the goods are ready. */
export async function applyOrderSideEffects(
  tx: Tx,
  orderId: string,
  newStatus: OrderStatus,
  userId: string
) {
  if (newStatus === "CANCELLED") {
    const unpaid = await tx.invoice.findFirst({
      where: { orderId, paidAmount: 0, status: { in: ["DRAFT", "ISSUED", "PENDING_PAYMENT", "OVERDUE"] } },
    });
    if (unpaid) {
      await tx.invoice.update({ where: { id: unpaid.id }, data: { status: "CANCELLED" } });
      await tx.statusHistory.create({
        data: {
          entityType: EntityType.INVOICE,
          entityId: unpaid.id,
          oldStatus: unpaid.status,
          newStatus: "CANCELLED",
          changedByUserId: userId,
          note: "Commande annulée",
        },
      });
    }
    await tx.delivery.updateMany({
      where: { orderId, status: { not: "DELIVERED" } },
      data: { status: "CANCELLED" },
    });
    return;
  }

  if (!INVOICED_FROM.includes(newStatus)) return;

  const order = await tx.order.findUniqueOrThrow({
    where: { id: orderId },
    include: {
      invoice: { select: { id: true } },
      delivery: { select: { id: true, status: true } },
      buyer: { select: { address: true, city: true } },
      producer: { select: { address: true, city: true } },
    },
  });

  if (!order.invoice) {
    const now = new Date();
    const invoice = await tx.invoice.create({
      data: {
        invoiceNumber: generateInvoiceNumber(),
        orderId,
        buyerId: order.buyerId,
        producerId: order.producerId,
        issuedAt: now,
        dueAt: addDays(now, INVOICE_DUE_DAYS),
        subtotalAmount: order.subtotal,
        deliveryAmount: order.deliveryFee,
        platformCommissionAmount: order.commission,
        totalAmount: order.totalAmount,
        currency: order.currency,
        status: "PENDING_PAYMENT",
      },
    });
    await tx.statusHistory.create({
      data: {
        entityType: EntityType.INVOICE,
        entityId: invoice.id,
        newStatus: "PENDING_PAYMENT",
        changedByUserId: userId,
        note: "Facture émise à la confirmation de la commande",
      },
    });
  }

  if (newStatus !== "READY_FOR_PICKUP") return;

  if (!order.delivery) {
    const delivery = await tx.delivery.create({
      data: {
        orderId,
        pickupAddress:
          [order.producer.address, order.producer.city].filter(Boolean).join(", ") || null,
        deliveryAddress:
          deliveryAddressFromNotes(order.notes) ??
          ([order.buyer.address, order.buyer.city].filter(Boolean).join(", ") || null),
      },
    });
    await tx.statusHistory.create({
      data: {
        entityType: EntityType.DELIVERY,
        entityId: delivery.id,
        newStatus: "UNASSIGNED",
        changedByUserId: userId,
        note: "Marchandise prête à enlever",
      },
    });
  } else if (order.delivery.status === "FAILED") {
    await tx.delivery.update({
      where: { id: order.delivery.id },
      data: { status: "UNASSIGNED", transporterId: null, pickedUpAt: null },
    });
  }
}

export async function syncOrderWithDelivery(
  tx: Tx,
  orderId: string,
  deliveryStatus: DeliveryStatus,
  userId: string
) {
  const target = ORDER_STATUS_BY_DELIVERY[deliveryStatus];
  if (!target) return;
  const order = await tx.order.findUniqueOrThrow({
    where: { id: orderId },
    select: { status: true },
  });
  // A cancelled, disputed or already delivered order must not be moved by the transporter.
  if (order.status === target || !SHIPPING_STATUSES.includes(order.status)) return;

  await tx.order.update({ where: { id: orderId }, data: { status: target } });
  await tx.statusHistory.create({
    data: {
      entityType: EntityType.ORDER,
      entityId: orderId,
      oldStatus: order.status,
      newStatus: target,
      changedByUserId: userId,
      note: "Suivi de la livraison",
    },
  });
}
