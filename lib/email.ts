/**
 * Email utility for Agrilink Congo
 * Requires SMTP configuration via environment variables:
 *   SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM
 * Also requires: npm install nodemailer @types/nodemailer
 */

export interface OrderConfirmationData {
  buyerName: string;
  buyerEmail: string;
  orderNumber: string;
  producerName: string;
  items: Array<{
    name: string;
    quantity: number;
    unit: string;
    unitPrice: number;
  }>;
  subtotal: number;
  commission: number;
  totalAmount: number;
  currency: string;
  deliveryInfo?: {
    firstName: string;
    lastName: string;
    address: string;
    city: string;
    phone: string;
  };
}

export interface PaymentConfirmationData {
  buyerName: string;
  buyerEmail: string;
  orderNumber: string;
  invoiceNumber: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  transactionReference?: string;
  isFullyPaid: boolean;
  remainingAmount?: number;
}

function formatAmt(n: number, currency: string) {
  return `${n.toLocaleString("fr-CG")} ${currency}`;
}

function baseHtml(title: string, body: string) {
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:600px;margin:32px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.1);">
    <div style="background:linear-gradient(135deg,#16a34a,#15803d);padding:32px 40px;color:#fff;">
      <h1 style="margin:0;font-size:22px;font-weight:700;">🌿 Agrilink Congo</h1>
      <p style="margin:6px 0 0;opacity:.85;font-size:14px;">${title}</p>
    </div>
    <div style="padding:32px 40px;">
      ${body}
    </div>
    <div style="background:#f9fafb;padding:20px 40px;border-top:1px solid #e5e7eb;text-align:center;color:#9ca3af;font-size:12px;">
      <p style="margin:0;">© ${year} Agrilink Congo · Plateforme agricole de la République du Congo</p>
      <p style="margin:4px 0 0;">Cet e-mail est généré automatiquement, merci de ne pas y répondre.</p>
    </div>
  </div>
</body>
</html>`;
}

async function getTransporter() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) return null;

  // Dynamic import so the app doesn't crash if nodemailer isn't installed yet
  let nodemailer: typeof import("nodemailer") | null = null;
  try {
    nodemailer = await import("nodemailer");
  } catch {
    console.warn("[Email] nodemailer not installed. Run: npm install nodemailer");
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT ?? "587"),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

const FROM = () =>
  process.env.SMTP_FROM
    ? `"Agrilink Congo" <${process.env.SMTP_FROM}>`
    : `"Agrilink Congo" <${process.env.SMTP_USER ?? "noreply@agrilink-congo.com"}>`;

/** Send order confirmation email to the buyer after a successful order. */
export async function sendOrderConfirmationEmail(data: OrderConfirmationData): Promise<void> {
  const transporter = await getTransporter();
  if (!transporter) return;

  try {
    const rows = data.items
      .map(
        (item) => `
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #f3f4f6;">${item.name}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #f3f4f6;text-align:right;">${item.quantity} ${item.unit}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #f3f4f6;text-align:right;">${formatAmt(item.unitPrice, data.currency)}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #f3f4f6;text-align:right;font-weight:600;">${formatAmt(item.quantity * item.unitPrice, data.currency)}</td>
      </tr>`
      )
      .join("");

    const deliveryBlock = data.deliveryInfo
      ? `<div style="margin-top:24px;padding:16px;background:#f0fdf4;border-radius:8px;border:1px solid #bbf7d0;">
          <p style="margin:0 0 6px;font-weight:600;color:#166534;font-size:14px;">📦 Adresse de livraison</p>
          <p style="margin:0;color:#374151;font-size:14px;">
            ${data.deliveryInfo.firstName} ${data.deliveryInfo.lastName}<br>
            ${data.deliveryInfo.address}, ${data.deliveryInfo.city}<br>
            Tél : ${data.deliveryInfo.phone}
          </p>
        </div>`
      : "";

    const body = `
      <p style="color:#374151;font-size:16px;margin-top:0;">Bonjour <strong>${data.buyerName}</strong>,</p>
      <p style="color:#6b7280;">Votre commande a été passée avec succès. En voici le récapitulatif :</p>

      <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:16px;margin:20px 0;">
        <p style="margin:0;font-weight:700;color:#166534;font-size:15px;">Commande N° ${data.orderNumber}</p>
        <p style="margin:4px 0 0;color:#15803d;font-size:13px;">Auprès de ${data.producerName}</p>
      </div>

      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <thead>
          <tr style="background:#f3f4f6;">
            <th style="padding:10px 12px;text-align:left;color:#6b7280;font-weight:600;">Produit</th>
            <th style="padding:10px 12px;text-align:right;color:#6b7280;font-weight:600;">Qté</th>
            <th style="padding:10px 12px;text-align:right;color:#6b7280;font-weight:600;">Prix unit.</th>
            <th style="padding:10px 12px;text-align:right;color:#6b7280;font-weight:600;">Montant</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
          <tr>
            <td colspan="3" style="padding:10px 12px;text-align:right;color:#6b7280;font-size:13px;">Sous-total</td>
            <td style="padding:10px 12px;text-align:right;font-weight:600;">${formatAmt(data.subtotal, data.currency)}</td>
          </tr>
          <tr>
            <td colspan="3" style="padding:4px 12px;text-align:right;color:#6b7280;font-size:13px;">Commission plateforme (5%)</td>
            <td style="padding:4px 12px;text-align:right;color:#6b7280;font-size:13px;">${formatAmt(data.commission, data.currency)}</td>
          </tr>
          <tr style="background:#f0fdf4;">
            <td colspan="3" style="padding:12px;text-align:right;font-weight:700;color:#166534;">Total à payer</td>
            <td style="padding:12px;text-align:right;font-weight:700;font-size:16px;color:#16a34a;">${formatAmt(data.totalAmount, data.currency)}</td>
          </tr>
        </tfoot>
      </table>

      ${deliveryBlock}

      <p style="margin-top:24px;color:#6b7280;font-size:14px;">
        Vous serez notifié à chaque étape de votre commande. Connectez-vous sur votre tableau de bord pour suivre l'avancement.
      </p>`;

    await transporter.sendMail({
      from: FROM(),
      to: data.buyerEmail,
      subject: `✅ Commande ${data.orderNumber} confirmée – Agrilink Congo`,
      html: baseHtml("Confirmation de commande", body),
    });
  } catch (error) {
    console.error("[Email] sendOrderConfirmationEmail failed:", error);
  }
}

/** Send payment confirmation email to the buyer after a payment is registered. */
export async function sendPaymentConfirmationEmail(data: PaymentConfirmationData): Promise<void> {
  const transporter = await getTransporter();
  if (!transporter) return;

  try {
    const refLine = data.transactionReference
      ? `<tr><td style="padding:6px 0;color:#6b7280;font-size:14px;">Référence :</td><td style="padding:6px 0;text-align:right;font-family:monospace;color:#374151;">${data.transactionReference}</td></tr>`
      : "";

    const statusBlock = data.isFullyPaid
      ? `<p style="margin:24px 0 0;text-align:center;color:#16a34a;font-weight:700;font-size:16px;">✅ Facture intégralement payée !</p>`
      : `<p style="margin:24px 0 0;color:#d97706;font-size:14px;">Reste à payer : <strong>${formatAmt(data.remainingAmount ?? 0, data.currency)}</strong></p>`;

    const body = `
      <p style="color:#374151;font-size:16px;margin-top:0;">Bonjour <strong>${data.buyerName}</strong>,</p>
      <p style="color:#6b7280;">Votre paiement a bien été enregistré. En voici le détail :</p>

      <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:20px;margin:20px 0;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:6px 0;color:#6b7280;font-size:14px;">Commande :</td>
            <td style="padding:6px 0;text-align:right;font-weight:700;color:#166534;">${data.orderNumber}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#6b7280;font-size:14px;">Facture :</td>
            <td style="padding:6px 0;text-align:right;color:#374151;">${data.invoiceNumber}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#6b7280;font-size:14px;">Montant payé :</td>
            <td style="padding:6px 0;text-align:right;font-weight:700;font-size:18px;color:#16a34a;">${formatAmt(data.amount, data.currency)}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#6b7280;font-size:14px;">Mode de paiement :</td>
            <td style="padding:6px 0;text-align:right;color:#374151;">${data.paymentMethod}</td>
          </tr>
          ${refLine}
        </table>
      </div>

      ${statusBlock}

      <p style="margin-top:20px;color:#6b7280;font-size:14px;">
        Conservez cet e-mail comme justificatif de votre paiement.
      </p>`;

    const subject = data.isFullyPaid
      ? `✅ Paiement complet – Commande ${data.orderNumber}`
      : `💳 Paiement partiel reçu – Commande ${data.orderNumber}`;

    await transporter.sendMail({
      from: FROM(),
      to: data.buyerEmail,
      subject,
      html: baseHtml("Confirmation de paiement", body),
    });
  } catch (error) {
    console.error("[Email] sendPaymentConfirmationEmail failed:", error);
  }
}
