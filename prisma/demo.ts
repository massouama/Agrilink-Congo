/**
 * Fills the database with invented activity, to see the platform as if it were busy.
 *   npm run db:demo          adds the data (replaces a previous demo)
 *   npm run db:demo:clear    removes it
 * Everything created here has an id starting with "demo-"; nothing else is touched,
 * except orders that were placed for a demo product.
 */
import {
  type DeliveryStatus,
  type EntityType,
  type InvoiceStatus,
  type OrderStatus,
  PrismaClient,
} from "@prisma/client";
import { addDays, addHours, format, subDays } from "date-fns";

const prisma = new PrismaClient();
const demo = { startsWith: "demo-" };

const PRODUCERS = [
  ["loemba", "Clarisse Loemba", "Madingou", "Route de Kayes"],
  ["okemba", "Firmin Okemba", "Djambala", "Quartier Centre"],
  ["massamba", "Coopérative Ya Bana", "Kinkala", "Village Matoumbou"],
  ["ibara", "Rosine Ibara", "Owando", "Quartier Ndinga"],
  ["tchicaya", "Pêcheurs de Matombi", "Pointe-Noire", "Plage de Matombi"],
] as const;

const BUYERS = [
  ["mampouya", "Restaurant Le Fleuve", "Brazzaville", "Avenue de la Corniche"],
  ["samba", "Grossiste Total Vivres", "Brazzaville", "Marché Total, Bacongo"],
  ["goma", "Hôtel de la Côte", "Pointe-Noire", "Avenue de Loango"],
] as const;

// producer, name, description, price, stock, unit
const PRODUCTS = [
  ["main", "Igname blanche", "Récoltée cette semaine", 650, 320, "kg"],
  ["main", "Ananas", "Mûrs, calibre moyen", 700, 150, "pièce"],
  ["loemba", "Arachides décortiquées", "Séchées au soleil", 1200, 80, "kg"],
  ["loemba", "Maïs en grains", "Sacs de 50 kg possibles", 450, 900, "kg"],
  ["okemba", "Pommes de terre des Plateaux", "Lavées et triées", 850, 400, "kg"],
  ["okemba", "Oignons", "Bulbes secs, bonne conservation", 950, 210, "kg"],
  ["massamba", "Foufou", "Farine de manioc, sac fermé", 600, 260, "kg"],
  ["massamba", "Piment frais", "Petit piment rouge", 2500, 35, "kg"],
  ["massamba", "Tomates", "Cueillies le matin", 900, 60, "kg"],
  ["ibara", "Huile de palme rouge", "Bidon de 5 litres", 6500, 24, "bidon"],
  ["ibara", "Café robusta", "En grains, non torréfié", 1800, 140, "kg"],
  ["tchicaya", "Poisson fumé", "Fumage au bois, prêt à cuisiner", 4500, 45, "kg"],
] as const;

type Step = "new" | "confirmed" | "ready" | "assigned" | "road" | "done" | "late" | "partial" | "dispute";

const STEPS: Record<Step, [OrderStatus, InvoiceStatus | null, DeliveryStatus | null]> = {
  new: ["PENDING", null, null],
  confirmed: ["PROCESSING", "PENDING_PAYMENT", null],
  ready: ["READY_FOR_PICKUP", "PAID", "UNASSIGNED"],
  assigned: ["ASSIGNED", "PAID", "ASSIGNED"],
  road: ["IN_TRANSIT", "PAID", "ON_ROUTE"],
  done: ["DELIVERED", "PAID", "DELIVERED"],
  late: ["DELIVERED", "OVERDUE", "DELIVERED"],
  partial: ["DELIVERED", "PARTIALLY_PAID", "DELIVERED"],
  dispute: ["DISPUTED", "DISPUTED", "DELIVERED"],
};

// days ago, buyer, [product index, quantity][], step
const ORDERS: [number, string, [number, number][], Step][] = [
  [58, "samba", [[3, 400]], "done"],
  [55, "main", [[0, 25], [1, 12]], "done"],
  [52, "goma", [[11, 12]], "done"],
  [49, "samba", [[0, 120]], "late"],
  [46, "mampouya", [[8, 20], [7, 3]], "done"],
  [43, "main", [[4, 30]], "done"],
  [40, "goma", [[1, 40]], "done"],
  [37, "samba", [[9, 10]], "partial"],
  [34, "main", [[11, 4]], "done"],
  [31, "mampouya", [[0, 35]], "done"],
  [28, "samba", [[6, 150]], "done"],
  [25, "main", [[2, 10], [3, 50]], "done"],
  [22, "goma", [[0, 60], [1, 30]], "done"],
  [19, "mampouya", [[5, 25]], "done"],
  [16, "main", [[1, 20]], "dispute"],
  [14, "samba", [[10, 40]], "done"],
  [12, "mampouya", [[0, 40]], "done"],
  [10, "main", [[9, 3]], "partial"],
  [8, "goma", [[8, 15]], "done"],
  [6, "main", [[0, 30]], "done"],
  [4, "samba", [[1, 60]], "road"],
  [3, "main", [[6, 40]], "road"],
  [3, "mampouya", [[11, 6]], "assigned"],
  [2, "goma", [[0, 80]], "ready"],
  [1, "main", [[4, 20], [5, 10]], "confirmed"],
  [1, "samba", [[1, 45]], "confirmed"],
  [0, "mampouya", [[0, 50]], "new"],
];

async function clear() {
  const orders = await prisma.order.findMany({
    where: {
      OR: [{ id: demo }, { buyerId: demo }, { producerId: demo }, { items: { some: { productId: demo } } }],
    },
    select: { id: true, invoice: { select: { id: true } }, delivery: { select: { id: true } } },
  });
  const orderId = { in: orders.map((o) => o.id) };
  const invoiceId = { in: orders.flatMap((o) => o.invoice?.id ?? []) };
  const deliveryId = { in: orders.flatMap((o) => o.delivery?.id ?? []) };

  await prisma.$transaction([
    prisma.statusHistory.deleteMany({
      where: { OR: [{ entityId: orderId }, { entityId: invoiceId }, { entityId: deliveryId }] },
    }),
    prisma.payment.deleteMany({ where: { OR: [{ orderId }, { invoiceId }] } }),
    prisma.transporterPayout.deleteMany({ where: { deliveryId } }),
    prisma.delivery.deleteMany({ where: { orderId } }),
    prisma.invoice.deleteMany({ where: { orderId } }),
    prisma.order.deleteMany({ where: { id: orderId } }),
    prisma.product.deleteMany({ where: { OR: [{ id: demo }, { producerId: demo }] } }),
    prisma.user.deleteMany({ where: { id: demo } }),
  ]);
}

async function testAccount(role: string) {
  const user = await prisma.user.findUnique({ where: { email: `${role}@agrilink.cg` } });
  if (!user) throw new Error(`Compte ${role}@agrilink.cg absent : lancez d'abord « npm run db:seed ».`);
  return user;
}

async function fill() {
  const [admin, producer, buyer, transporter] = await Promise.all(
    ["admin", "producteur", "acheteur", "transporteur"].map(testAccount)
  );

  const person = (role: "PRODUCER" | "BUYER") => (u: readonly [string, string, string, string], i: number) => ({
    id: `demo-${u[0]}`,
    email: `${u[0]}@exemple.invalid`,
    name: u[1],
    password: "-", // not a valid hash: nobody can sign in with these accounts
    role,
    status: "ACTIVE" as const,
    phone: `+242 00 000 00 ${String(i + (role === "BUYER" ? 20 : 10))}`,
    city: u[2],
    address: u[3],
  });
  await prisma.user.createMany({
    data: [...PRODUCERS.map(person("PRODUCER")), ...BUYERS.map(person("BUYER"))],
  });

  const producerId = (key: string) => (key === "main" ? producer.id : `demo-${key}`);
  await prisma.product.createMany({
    data: PRODUCTS.map(([owner, name, description, price, stock, unit], i) => ({
      id: `demo-produit-${i}`,
      producerId: producerId(owner),
      name,
      description,
      price,
      stock,
      unit,
      status: "PUBLISHED" as const,
      createdAt: addHours(subDays(new Date(), 1), -i),
    })),
  });

  const address = (u: { address: string | null; city: string | null }) =>
    [u.address, u.city].filter(Boolean).join(", ");
  const users = new Map(
    (await prisma.user.findMany({ where: { OR: [{ id: demo }, { id: { in: [producer.id, buyer.id] } }] } })).map(
      (u) => [u.id, u]
    )
  );

  for (const [n, [daysAgo, buyerKey, lines, step]] of ORDERS.entries()) {
    const id = `demo-${String(n).padStart(2, "0")}`;
    const [orderStatus, invoiceStatus, deliveryStatus] = STEPS[step];
    const createdAt = addHours(subDays(new Date(), daysAgo), daysAgo ? -(n % 7) : -1);
    const from = users.get(producerId(PRODUCTS[lines[0][0]][0]));
    const to = users.get(buyerKey === "main" ? buyer.id : `demo-${buyerKey}`);
    if (!from || !to) throw new Error(`Commande ${id} mal décrite`);

    const items = lines.map(([p, quantity]) => ({
      productId: `demo-produit-${p}`,
      quantity,
      unitPrice: PRODUCTS[p][3],
      total: PRODUCTS[p][3] * quantity,
    }));
    const subtotal = items.reduce((sum, i) => sum + i.total, 0);
    const commission = Math.round(subtotal * 0.05);
    const deliveryFee = from.city === to.city ? 2500 : 7500;
    const totalAmount = subtotal + commission + deliveryFee;
    const paidAmount =
      invoiceStatus === "PAID" ? totalAmount : invoiceStatus === "PARTIALLY_PAID" ? Math.round(totalAmount / 2000) * 1000 : 0;
    const orderNumber = `CMD-${format(createdAt, "yyyyMMdd")}-${4100 + n}`;

    await prisma.order.create({
      data: {
        id,
        orderNumber,
        buyerId: to.id,
        producerId: from.id,
        status: orderStatus,
        subtotal,
        commission,
        deliveryFee,
        totalAmount,
        createdAt,
        items: { create: items },
      },
    });
    const history = [
      { entityType: "ORDER" as EntityType, entityId: id, newStatus: "PENDING", changedByUserId: to.id, note: "Commande créée par l'acheteur", createdAt },
    ];

    if (invoiceStatus) {
      const issuedAt = addHours(createdAt, 3);
      await prisma.invoice.create({
        data: {
          id: `${id}-facture`,
          invoiceNumber: `FAC-${format(issuedAt, "yyyyMM")}-${4100 + n}`,
          orderId: id,
          buyerId: to.id,
          producerId: from.id,
          issuedAt,
          createdAt: issuedAt,
          dueAt: addDays(issuedAt, 30),
          subtotalAmount: subtotal,
          deliveryAmount: deliveryFee,
          platformCommissionAmount: commission,
          totalAmount,
          paidAmount,
          status: invoiceStatus,
        },
      });
      if (paidAmount > 0) {
        const paidAt = addHours(issuedAt, 5);
        await prisma.payment.create({
          data: {
            id: `${id}-paiement`,
            orderId: id,
            invoiceId: `${id}-facture`,
            payerId: to.id,
            amount: paidAmount,
            paymentMethod: ["Airtel Money", "MTN Mobile Money", "Virement bancaire"][n % 3],
            transactionReference: `DEMO-${4100 + n}`,
            status: "PAID",
            paidAt,
            createdAt: paidAt,
          },
        });
      }
      history.push({
        entityType: "INVOICE", entityId: `${id}-facture`, newStatus: invoiceStatus, changedByUserId: from.id,
        note: "Facture émise à la confirmation de la commande", createdAt: issuedAt,
      });
    }

    if (deliveryStatus) {
      const scheduledAt = addDays(createdAt, 2);
      const delivered = deliveryStatus === "DELIVERED";
      const transporterFee = Math.round(deliveryFee * 0.8);
      await prisma.delivery.create({
        data: {
          id: `${id}-livraison`,
          orderId: id,
          transporterId: deliveryStatus === "UNASSIGNED" ? null : transporter.id,
          status: deliveryStatus,
          pickupAddress: address(from),
          deliveryAddress: address(to),
          scheduledAt,
          pickedUpAt: delivered || deliveryStatus === "ON_ROUTE" ? scheduledAt : null,
          deliveredAt: delivered ? addHours(scheduledAt, 6) : null,
          transporterFee,
          createdAt: addDays(createdAt, 1),
          ...(delivered && {
            payout: {
              create: {
                transporterId: transporter.id,
                amount: transporterFee,
                status: daysAgo > 15 ? "PAID" : "PENDING",
                paymentMethod: daysAgo > 15 ? "Airtel Money" : null,
                processedAt: daysAgo > 15 ? addDays(scheduledAt, 7) : null,
                createdAt: addHours(scheduledAt, 6),
              },
            },
          }),
        },
      });
      history.push({
        entityType: "DELIVERY", entityId: `${id}-livraison`, newStatus: deliveryStatus, changedByUserId: admin.id,
        note: "Livraison organisée", createdAt: addDays(createdAt, 1),
      });
    }
    await prisma.statusHistory.createMany({ data: history });
  }
}

async function main() {
  await clear();
  if (process.argv.includes("--clear")) {
    console.log("Données de démonstration supprimées.");
    return;
  }
  await fill();
  console.log(`${PRODUCTS.length} produits et ${ORDERS.length} commandes de démonstration ajoutés.`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
