// Signs in with every seeded role and checks that the pages render.
const base = process.env.BASE_URL ?? "http://localhost:3000";
const common = ["/dashboard", "/dashboard/deliveries"];
const trade = ["/dashboard/orders", "/dashboard/payments", "/dashboard/invoices", "/dashboard/invoices/paid", "/dashboard/invoices/pending", "/dashboard/invoices/overdue"];
const roles = {
  "admin@agrilink.cg": ["admin123", [...common, ...trade, "/dashboard/users", "/dashboard/earnings"]],
  "producteur@agrilink.cg": ["user123", [...common, ...trade, "/dashboard/my-products", "/dashboard/profile"]],
  "acheteur@agrilink.cg": ["user123", [...common, ...trade, "/dashboard/products", "/dashboard/profile"]],
  "transporteur@agrilink.cg": ["user123", [...common, "/dashboard/earnings", "/dashboard/profile"]],
};

let failures = 0;
function report(ok, label) {
  if (!ok) failures++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}`);
}

function client() {
  const jar = new Map();
  return async (path, init = {}) => {
    const res = await fetch(base + path, {
      redirect: "manual",
      ...init,
      headers: { ...init.headers, cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") },
    });
    for (const c of res.headers.getSetCookie()) {
      const [pair] = c.split(";");
      jar.set(pair.slice(0, pair.indexOf("=")), pair.slice(pair.indexOf("=") + 1));
    }
    return res;
  };
}

async function login(request, email, password) {
  const { csrfToken } = await (await request("/api/auth/csrf")).json();
  await request("/api/auth/callback/credentials", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ email, password, csrfToken }),
  });
  return (await (await request("/api/auth/session")).json())?.user;
}

for (const path of ["/", "/products", "/auth/login", "/auth/register"]) {
  report((await client()(path)).status === 200, path);
}
report(!(await login(client(), "admin@agrilink.cg", "wrong")), "wrong password is rejected");

for (const [email, [password, paths]] of Object.entries(roles)) {
  const request = client();
  const user = await login(request, email, password);
  report(user?.email === email && Boolean(user.role), `login ${email}`);
  for (const path of paths) {
    const res = await request(path);
    const body = await res.text();
    report(res.status === 200 && !body.includes("data-dgst"), `${email} ${path} (${res.status})`);
  }
  if (!email.startsWith("transporteur")) {
    const { invoices } = await (await request("/api/invoices")).json();
    const id = invoices?.[0]?.id;
    const order = invoices?.[0]?.orderId;
    for (const path of [`/dashboard/invoices/${id}`, `/dashboard/orders/${order}`, `/api/invoices/${id}/pdf`, `/api/status-history/invoice/${id}`]) {
      const res = await request(path);
      report(res.status === 200, `${email} ${path} (${res.status})`);
    }
  }
}

if (failures) {
  console.error(`${failures} check(s) failed`);
  process.exit(1);
}
