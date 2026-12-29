import { UserRole, InvoiceStatus, OrderStatus, DeliveryStatus, PaymentStatus } from "@prisma/client";
import { Session } from "next-auth";

export function isAdmin(session: Session | null): boolean {
  return session?.user?.role === UserRole.ADMIN;
}

export function isBuyer(session: Session | null): boolean {
  return session?.user?.role === UserRole.BUYER;
}

export function isProducer(session: Session | null): boolean {
  return session?.user?.role === UserRole.PRODUCER;
}

export function isTransporter(session: Session | null): boolean {
  return session?.user?.role === UserRole.TRANSPORTER;
}

export function canViewInvoice(
  session: Session | null,
  invoice: { buyerId: string; producerId: string }
): boolean {
  if (!session?.user) return false;
  if (isAdmin(session)) return true;
  if (isBuyer(session) && invoice.buyerId === session.user.id) return true;
  if (isProducer(session) && invoice.producerId === session.user.id) return true;
  return false;
}

export function canViewOrder(
  session: Session | null,
  order: { buyerId: string; producerId: string }
): boolean {
  if (!session?.user) return false;
  if (isAdmin(session)) return true;
  if (isBuyer(session) && order.buyerId === session.user.id) return true;
  if (isProducer(session) && order.producerId === session.user.id) return true;
  return false;
}

export function canChangeInvoiceStatus(
  session: Session | null,
  currentStatus: InvoiceStatus,
  newStatus: InvoiceStatus
): boolean {
  if (!session?.user) return false;
  if (isAdmin(session)) return true;

  // Buyers can confirm payment
  if (isBuyer(session)) {
    const allowedTransitions: Partial<Record<InvoiceStatus, InvoiceStatus[]>> = {
      [InvoiceStatus.PENDING_PAYMENT]: [InvoiceStatus.DISPUTED],
      [InvoiceStatus.PARTIALLY_PAID]: [InvoiceStatus.DISPUTED],
    };
    return allowedTransitions[currentStatus]?.includes(newStatus) ?? false;
  }

  // Producers can dispute or cancel
  if (isProducer(session)) {
    const allowedTransitions: Partial<Record<InvoiceStatus, InvoiceStatus[]>> = {
      [InvoiceStatus.PENDING_PAYMENT]: [InvoiceStatus.DISPUTED],
      [InvoiceStatus.PARTIALLY_PAID]: [InvoiceStatus.DISPUTED],
    };
    return allowedTransitions[currentStatus]?.includes(newStatus) ?? false;
  }

  return false;
}

// Cash, transfers and cheques count as paid only once the platform has received them.
// Buyers pay online; CinetPay's webhook confirms those payments.
export function canRegisterPayment(session: Session | null): boolean {
  return !!session?.user && isAdmin(session);
}

// Build invoice filters based on user role
export function buildInvoiceFilters(session: Session) {
  const userId = session.user.id;
  const role = session.user.role;

  if (role === UserRole.ADMIN) return {};
  if (role === UserRole.BUYER) return { buyerId: userId };
  if (role === UserRole.PRODUCER) return { producerId: userId };
  // Transporters don't access invoices
  return { id: "NONE" };
}

export function buildOrderFilters(session: Session) {
  const userId = session.user.id;
  const role = session.user.role;

  if (role === UserRole.ADMIN) return {};
  if (role === UserRole.BUYER) return { buyerId: userId };
  if (role === UserRole.PRODUCER) return { producerId: userId };
  return { id: "NONE" };
}

export function buildDeliveryFilters(session: Session) {
  const userId = session.user.id;
  const role = session.user.role;

  if (role === UserRole.ADMIN) return {};
  if (role === UserRole.TRANSPORTER) return { transporterId: userId };
  if (role === UserRole.BUYER) return { order: { buyerId: userId } };
  if (role === UserRole.PRODUCER) return { order: { producerId: userId } };
  return { id: "NONE" };
}
