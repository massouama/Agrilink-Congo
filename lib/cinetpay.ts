const API_URL = "https://api-checkout.cinetpay.com/v2";

export async function initiatePayment(params: {
  transactionId: string;
  amount: number;
  currency: string;
  description: string;
  returnUrl: string;
  notifyUrl: string;
  customerName: string;
  customerEmail: string;
}): Promise<{ paymentUrl: string; paymentToken: string }> {
  const res = await fetch(`${API_URL}/payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apikey: process.env.CINETPAY_API_KEY,
      site_id: process.env.CINETPAY_SITE_ID,
      transaction_id: params.transactionId,
      amount: Math.round(params.amount),
      currency: params.currency,
      description: params.description,
      return_url: params.returnUrl,
      notify_url: params.notifyUrl,
      channels: "MOBILE_MONEY",
      customer_name: params.customerName,
      customer_email: params.customerEmail,
    }),
  });

  const data = await res.json() as { code: string; message?: string; data?: { payment_url: string; payment_token: string } };
  if (data.code !== "201") throw new Error(data.message ?? "Erreur CinetPay");

  return {
    paymentUrl: data.data!.payment_url,
    paymentToken: data.data!.payment_token,
  };
}

export async function checkPayment(transactionId: string): Promise<{
  status: string;
  paymentMethod: string;
}> {
  const res = await fetch(`${API_URL}/payment/check`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apikey: process.env.CINETPAY_API_KEY,
      site_id: process.env.CINETPAY_SITE_ID,
      transaction_id: transactionId,
    }),
  });

  const data = await res.json() as { code: string; message?: string; data?: { status: string; payment_method?: string } };
  if (data.code !== "00") throw new Error(data.message ?? "Erreur vérification CinetPay");

  return {
    status: data.data!.status,
    paymentMethod: data.data!.payment_method ?? "CinetPay Mobile Money",
  };
}
