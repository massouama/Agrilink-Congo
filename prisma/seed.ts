import { PrismaClient, UserRole, AccountStatus, OrderStatus, InvoiceStatus, PaymentStatus, DeliveryStatus, ProductStatus, EntityType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { addDays, subDays } from "date-fns";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Create users
  const adminPassword = await bcrypt.hash("admin123", 12);
  const userPassword = await bcrypt.hash("user123", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@agrilink.cg" },
    update: {},
    create: {
      email: "admin@agrilink.cg",
      name: "Administrateur Agrilink",
      password: adminPassword,
      role: UserRole.ADMIN,
      status: AccountStatus.ACTIVE,
      phone: "+242 06 123 4567",
      city: "Brazzaville",
    },
  });

  const producer = await prisma.user.upsert({
    where: { email: "producteur@agrilink.cg" },
    update: {},
    create: {
      email: "producteur@agrilink.cg",
      name: "Jean-Pierre Moukala",
      password: userPassword,
      role: UserRole.PRODUCER,
      status: AccountStatus.ACTIVE,
      phone: "+242 05 987 6543",
      city: "Pointe-Noire",
      address: "Quartier Loandjili",
    },
  });

  const buyer = await prisma.user.upsert({
    where: { email: "acheteur@agrilink.cg" },
    update: {},
    create: {
      email: "acheteur@agrilink.cg",
      name: "Marie Nganga",
      password: userPassword,
      role: UserRole.BUYER,
      status: AccountStatus.ACTIVE,
      phone: "+242 06 555 7890",
      city: "Brazzaville",
      address: "Avenue de l'Indépendance",
    },
  });

  const transporter = await prisma.user.upsert({
    where: { email: "transporteur@agrilink.cg" },
    update: {},
    create: {
      email: "transporteur@agrilink.cg",
      name: "Paul Mbemba",
      password: userPassword,
      role: UserRole.TRANSPORTER,
      status: AccountStatus.ACTIVE,
      phone: "+242 05 333 2211",
      city: "Brazzaville",
    },
  });

  // Create products
  const manioc = await prisma.product.create({
    data: {
      name: "Manioc frais",
      description: "Manioc frais de qualité supérieure, récolte du jour",
      price: 500,
      stock: 500,
      unit: "kg",
      producerId: producer.id,
      status: ProductStatus.PUBLISHED,
    },
  });

  const bananes = await prisma.product.create({
    data: {
      name: "Bananes plantain",
      description: "Bananes plantain mûres, idéales pour la cuisson",
      price: 800,
      stock: 200,
      unit: "régime",
      producerId: producer.id,
      status: ProductStatus.PUBLISHED,
    },
  });

  // Helper to create a complete order with invoice
  async function createOrder(opts: {
    orderNumber: string;
    orderStatus: OrderStatus;
    invoiceStatus: InvoiceStatus;
    paymentStatus?: PaymentStatus;
    deliveryStatus?: DeliveryStatus;
    daysAgo: number;
    daysUntilDue: number;
    quantity: number;
    unitPrice: number;
    productId: string;
    paidAmount?: number;
  }) {
    const subtotal = opts.quantity * opts.unitPrice;
    const deliveryFee = 2500;
    const commission = Math.round(subtotal * 0.05);
    const totalAmount = subtotal + deliveryFee;
    const createdAt = subDays(new Date(), opts.daysAgo);
    const dueAt = addDays(createdAt, opts.daysUntilDue);

    const order = await prisma.order.create({
      data: {
        orderNumber: opts.orderNumber,
        buyerId: buyer.id,
        producerId: producer.id,
        status: opts.orderStatus,
        subtotal,
        deliveryFee,
        commission,
        totalAmount,
        currency: "XAF",
        createdAt,
        items: {
          create: {
            productId: opts.productId,
            quantity: opts.quantity,
            unitPrice: opts.unitPrice,
            total: opts.quantity * opts.unitPrice,
          },
        },
      },
    });

    await prisma.statusHistory.create({
      data: {
        entityType: EntityType.ORDER,
        entityId: order.id,
        oldStatus: null,
        newStatus: "DRAFT",
        changedByUserId: buyer.id,
        note: "Commande créée",
        createdAt,
      },
    });

    if (opts.orderStatus !== OrderStatus.DRAFT) {
      await prisma.statusHistory.create({
        data: {
          entityType: EntityType.ORDER,
          entityId: order.id,
          oldStatus: "DRAFT",
          newStatus: opts.orderStatus,
          changedByUserId: admin.id,
          note: "Statut mis à jour",
          createdAt: addDays(createdAt, 1),
        },
      });
    }

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber: `INV-${opts.orderNumber}`,
        orderId: order.id,
        buyerId: buyer.id,
        producerId: producer.id,
        issuedAt: createdAt,
        dueAt,
        subtotalAmount: subtotal,
        deliveryAmount: deliveryFee,
        platformCommissionAmount: commission,
        totalAmount,
        paidAmount: opts.paidAmount ?? 0,
        currency: "XAF",
        status: opts.invoiceStatus,
        createdAt,
      },
    });

    await prisma.statusHistory.create({
      data: {
        entityType: EntityType.INVOICE,
        entityId: invoice.id,
        oldStatus: null,
        newStatus: "ISSUED",
        changedByUserId: admin.id,
        note: "Facture émise",
        createdAt,
      },
    });

    if (opts.invoiceStatus !== InvoiceStatus.ISSUED) {
      await prisma.statusHistory.create({
        data: {
          entityType: EntityType.INVOICE,
          entityId: invoice.id,
          oldStatus: "ISSUED",
          newStatus: opts.invoiceStatus,
          changedByUserId: opts.paymentStatus === PaymentStatus.PAID ? buyer.id : admin.id,
          note: opts.invoiceStatus === InvoiceStatus.PAID ? "Paiement reçu" : "Statut mis à jour",
          createdAt: addDays(createdAt, 2),
        },
      });
    }

    if (opts.paymentStatus) {
      await prisma.payment.create({
        data: {
          orderId: order.id,
          invoiceId: invoice.id,
          payerId: buyer.id,
          amount: opts.paidAmount ?? totalAmount,
          currency: "XAF",
          paymentMethod: "Mobile Money",
          transactionReference: `TXN-${opts.orderNumber}`,
          status: opts.paymentStatus,
          paidAt: opts.paymentStatus === PaymentStatus.PAID ? addDays(createdAt, 1) : null,
          createdAt,
        },
      });
    }

    if (opts.deliveryStatus) {
      const delivery = await prisma.delivery.create({
        data: {
          orderId: order.id,
          transporterId: transporter.id,
          status: opts.deliveryStatus,
          pickupAddress: "Quartier Loandjili, Pointe-Noire",
          deliveryAddress: "Avenue de l'Indépendance, Brazzaville",
          scheduledAt: addDays(createdAt, 2),
          deliveredAt: opts.deliveryStatus === DeliveryStatus.DELIVERED ? addDays(createdAt, 3) : null,
          createdAt,
        },
      });

      await prisma.statusHistory.create({
        data: {
          entityType: EntityType.DELIVERY,
          entityId: delivery.id,
          oldStatus: null,
          newStatus: opts.deliveryStatus,
          changedByUserId: transporter.id,
          note: "Livraison assignée",
          createdAt,
        },
      });
    }

    return { order, invoice };
  }

  // Paid orders
  await createOrder({
    orderNumber: "ORD-2024-001",
    orderStatus: OrderStatus.DELIVERED,
    invoiceStatus: InvoiceStatus.PAID,
    paymentStatus: PaymentStatus.PAID,
    deliveryStatus: DeliveryStatus.DELIVERED,
    daysAgo: 30,
    daysUntilDue: 15,
    quantity: 50,
    unitPrice: 500,
    productId: manioc.id,
    paidAmount: 27500,
  });

  await createOrder({
    orderNumber: "ORD-2024-002",
    orderStatus: OrderStatus.DELIVERED,
    invoiceStatus: InvoiceStatus.PAID,
    paymentStatus: PaymentStatus.PAID,
    deliveryStatus: DeliveryStatus.DELIVERED,
    daysAgo: 20,
    daysUntilDue: 15,
    quantity: 10,
    unitPrice: 800,
    productId: bananes.id,
    paidAmount: 10500,
  });

  // Pending orders
  await createOrder({
    orderNumber: "ORD-2024-003",
    orderStatus: OrderStatus.PROCESSING,
    invoiceStatus: InvoiceStatus.PENDING_PAYMENT,
    daysAgo: 5,
    daysUntilDue: 30,
    quantity: 100,
    unitPrice: 500,
    productId: manioc.id,
  });

  await createOrder({
    orderNumber: "ORD-2024-004",
    orderStatus: OrderStatus.IN_TRANSIT,
    invoiceStatus: InvoiceStatus.PENDING_PAYMENT,
    deliveryStatus: DeliveryStatus.ON_ROUTE,
    daysAgo: 3,
    daysUntilDue: 15,
    quantity: 20,
    unitPrice: 800,
    productId: bananes.id,
  });

  // Overdue orders
  await createOrder({
    orderNumber: "ORD-2024-005",
    orderStatus: OrderStatus.DELIVERED,
    invoiceStatus: InvoiceStatus.OVERDUE,
    deliveryStatus: DeliveryStatus.DELIVERED,
    daysAgo: 45,
    daysUntilDue: 15,
    quantity: 200,
    unitPrice: 500,
    productId: manioc.id,
  });

  // Partially paid
  await createOrder({
    orderNumber: "ORD-2024-006",
    orderStatus: OrderStatus.DELIVERED,
    invoiceStatus: InvoiceStatus.PARTIALLY_PAID,
    paymentStatus: PaymentStatus.PARTIALLY_REFUNDED,
    deliveryStatus: DeliveryStatus.DELIVERED,
    daysAgo: 15,
    daysUntilDue: 30,
    quantity: 30,
    unitPrice: 800,
    productId: bananes.id,
    paidAmount: 10000,
  });

  // Disputed
  await createOrder({
    orderNumber: "ORD-2024-007",
    orderStatus: OrderStatus.DISPUTED,
    invoiceStatus: InvoiceStatus.DISPUTED,
    daysAgo: 10,
    daysUntilDue: 15,
    quantity: 75,
    unitPrice: 500,
    productId: manioc.id,
  });

  console.log("✅ Database seeded successfully!");
  console.log("\n📋 Test accounts:");
  console.log("  Admin:       admin@agrilink.cg     / admin123");
  console.log("  Producer:    producteur@agrilink.cg / user123");
  console.log("  Buyer:       acheteur@agrilink.cg  / user123");
  console.log("  Transporter: transporteur@agrilink.cg / user123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
