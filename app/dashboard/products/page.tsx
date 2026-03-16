"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  X,
  Package,
  CheckCircle,
  Loader2,
  MapPin,
  ArrowRight,
  ArrowLeft,
  Truck,
  CreditCard,
  User,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

// ─── Types ───────────────────────────────────────────────────────────────────

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: string;
  stock: number;
  unit: string;
  imageUrl: string | null;
  producerId: string;
  producer: { id: string; name: string; city: string | null };
};

type CartItem = {
  productId: string;
  name: string;
  price: number;
  unit: string;
  producerId: string;
  producerName: string;
  quantity: number;
  stock: number;
};

type CartGroup = {
  producerId: string;
  producerName: string;
  items: CartItem[];
  subtotal: number;
  commission: number;
  total: number;
};

type OrderSuccess = {
  orderNumber: string;
  producerName: string;
  orderId: string;
};

type DeliveryInfo = {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  city: string;
};

type BillingChoice = "same" | "different";

type BillingInfo = {
  firstName: string;
  lastName: string;
  address: string;
  city: string;
};

// "cart" | "delivery" | "billing"
type CheckoutStep = "cart" | "delivery" | "billing";

// ─── Product visual helper ────────────────────────────────────────────────────

function getProductVisual(name: string): { emoji: string; from: string; to: string } {
  const n = name.toLowerCase();
  if (n.includes("manioc") || n.includes("cassave") || n.includes("tapioca"))
    return { emoji: "🌿", from: "from-lime-100", to: "to-green-200" };
  if (n.includes("banane") || n.includes("plantain"))
    return { emoji: "🍌", from: "from-yellow-100", to: "to-amber-200" };
  if (n.includes("tomate")) return { emoji: "🍅", from: "from-red-100", to: "to-rose-200" };
  if (n.includes("maïs") || n.includes("mais"))
    return { emoji: "🌽", from: "from-yellow-100", to: "to-orange-200" };
  if (
    n.includes("poisson") ||
    n.includes("tilapia") ||
    n.includes("capitaine") ||
    n.includes("sardine")
  )
    return { emoji: "🐟", from: "from-blue-100", to: "to-cyan-200" };
  if (n.includes("poulet") || n.includes("volaille") || n.includes("dindon"))
    return { emoji: "🐓", from: "from-amber-100", to: "to-orange-200" };
  if (n.includes("bœuf") || n.includes("viande") || n.includes("mouton") || n.includes("chèvre"))
    return { emoji: "🥩", from: "from-red-100", to: "to-orange-100" };
  if (n.includes("arachide") || n.includes("cacahuète"))
    return { emoji: "🥜", from: "from-amber-100", to: "to-yellow-200" };
  if (n.includes("igname") || n.includes("patate"))
    return { emoji: "🥔", from: "from-orange-100", to: "to-amber-200" };
  if (n.includes("oignon") || n.includes("ail"))
    return { emoji: "🧅", from: "from-purple-50", to: "to-pink-100" };
  if (n.includes("piment") || n.includes("poivron"))
    return { emoji: "🌶️", from: "from-red-100", to: "to-red-200" };
  if (n.includes("avocat")) return { emoji: "🥑", from: "from-green-100", to: "to-emerald-200" };
  if (n.includes("mangue")) return { emoji: "🥭", from: "from-orange-100", to: "to-yellow-200" };
  if (n.includes("ananas")) return { emoji: "🍍", from: "from-yellow-100", to: "to-green-100" };
  if (n.includes("café")) return { emoji: "☕", from: "from-amber-200", to: "to-stone-300" };
  if (n.includes("cacao") || n.includes("chocolat"))
    return { emoji: "🍫", from: "from-amber-200", to: "to-orange-300" };
  if (n.includes("haricot") || n.includes("niébé"))
    return { emoji: "🫘", from: "from-green-100", to: "to-teal-100" };
  if (n.includes("feuille") || n.includes("légume"))
    return { emoji: "🥬", from: "from-green-100", to: "to-emerald-100" };
  if (n.includes("huile") || n.includes("palme"))
    return { emoji: "🫙", from: "from-amber-100", to: "to-yellow-200" };
  if (n.includes("riz")) return { emoji: "🍚", from: "from-stone-50", to: "to-gray-100" };
  return { emoji: "🌾", from: "from-green-50", to: "to-emerald-100" };
}

// ─── Step indicator ───────────────────────────────────────────────────────────

function StepBar({ step }: { step: CheckoutStep }) {
  const steps: { key: CheckoutStep; label: string; icon: React.ReactNode }[] = [
    { key: "cart", label: "Panier", icon: <ShoppingCart className="w-3.5 h-3.5" /> },
    { key: "delivery", label: "Livraison", icon: <Truck className="w-3.5 h-3.5" /> },
    { key: "billing", label: "Facturation", icon: <CreditCard className="w-3.5 h-3.5" /> },
  ];
  const idx = steps.findIndex((s) => s.key === step);
  return (
    <div className="flex items-center gap-1 px-5 py-3 border-b border-gray-100 bg-gray-50 flex-shrink-0">
      {steps.map((s, i) => (
        <div key={s.key} className="flex items-center gap-1 flex-1">
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold flex-1 justify-center
              ${i < idx ? "bg-green-100 text-green-700" : i === idx ? "bg-green-600 text-white" : "bg-gray-100 text-gray-400"}`}
          >
            {s.icon}
            <span className="hidden sm:inline">{s.label}</span>
          </div>
          {i < steps.length - 1 && (
            <div className={`w-4 h-0.5 flex-shrink-0 ${i < idx ? "bg-green-400" : "bg-gray-200"}`} />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function DashboardProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutGroup, setCheckoutGroup] = useState<CartGroup | null>(null);
  const [checkoutStep, setCheckoutStep] = useState<CheckoutStep>("cart");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [orderSuccesses, setOrderSuccesses] = useState<OrderSuccess[]>([]);

  const [delivery, setDelivery] = useState<DeliveryInfo>({
    firstName: "",
    lastName: "",
    phone: "",
    address: "",
    city: "",
  });
  const [billingChoice, setBillingChoice] = useState<BillingChoice>("same");
  const [billing, setBilling] = useState<BillingInfo>({
    firstName: "",
    lastName: "",
    address: "",
    city: "",
  });

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 380);
    return () => clearTimeout(t);
  }, [search]);

  // Fetch products
  const fetchProducts = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);

    fetch(`/api/products?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setProducts(data.products ?? []);
        setTotalProducts(data.pagination?.total ?? 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [debouncedSearch]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // ─── Cart helpers ─────────────────────────────────────────────────────────

  const cartCount = cart.reduce((acc, i) => acc + i.quantity, 0);

  const cartGroups: CartGroup[] = Object.values(
    cart.reduce(
      (acc, item) => {
        if (!acc[item.producerId]) {
          acc[item.producerId] = {
            producerId: item.producerId,
            producerName: item.producerName,
            items: [],
            subtotal: 0,
            commission: 0,
            total: 0,
          };
        }
        acc[item.producerId].items.push(item);
        return acc;
      },
      {} as Record<string, CartGroup>
    )
  ).map((g) => {
    const subtotal = g.items.reduce((acc, i) => acc + i.price * i.quantity, 0);
    const commission = Math.round(subtotal * 0.05);
    return { ...g, subtotal, commission, total: subtotal + commission };
  });

  function addToCart(product: Product) {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: Number(product.price),
          unit: product.unit,
          producerId: product.producerId,
          producerName: product.producer.name,
          quantity: 1,
          stock: product.stock,
        },
      ];
    });
    setCartOpen(true);
  }

  function updateQuantity(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) =>
          i.productId === productId
            ? { ...i, quantity: Math.max(0, Math.min(i.stock, i.quantity + delta)) }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  }

  function removeFromCart(productId: string) {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }

  function getCartQty(productId: string) {
    return cart.find((i) => i.productId === productId)?.quantity ?? 0;
  }

  // ─── Checkout flow ─────────────────────────────────────────────────────────

  function openCheckout(group: CartGroup) {
    setCheckoutGroup(group);
    setCheckoutStep("delivery");
    setCheckoutError(null);
    setBillingChoice("same");
    setBilling({ firstName: "", lastName: "", address: "", city: "" });

    // Pre-fill delivery from saved profile
    fetch("/api/profile")
      .then((r) => r.json())
      .then((data) => {
        const u = data.user;
        if (!u) return;
        const parts = (u.name ?? "").trim().split(" ");
        const firstName = parts[0] ?? "";
        const lastName = parts.slice(1).join(" ");
        setDelivery({
          firstName,
          lastName,
          phone: u.phone ?? "",
          address: u.address ?? "",
          city: u.city ?? "",
        });
      })
      .catch(() => {
        setDelivery({ firstName: "", lastName: "", phone: "", address: "", city: "" });
      });
  }

  function closeCheckout() {
    setCheckoutGroup(null);
    setCheckoutStep("cart");
    setCheckoutError(null);
  }

  function deliveryValid() {
    return (
      delivery.firstName.trim() &&
      delivery.lastName.trim() &&
      delivery.phone.trim() &&
      delivery.address.trim() &&
      delivery.city.trim()
    );
  }

  function billingValid() {
    if (billingChoice === "same") return true;
    return (
      billing.firstName.trim() &&
      billing.lastName.trim() &&
      billing.address.trim() &&
      billing.city.trim()
    );
  }

  async function submitOrder() {
    if (!checkoutGroup) return;
    setCheckoutLoading(true);
    setCheckoutError(null);

    const billingData =
      billingChoice === "same"
        ? {
            firstName: delivery.firstName,
            lastName: delivery.lastName,
            address: delivery.address,
            city: delivery.city,
          }
        : billing;

    const orderMeta = {
      delivery,
      billing: { ...billingData, sameAsDelivery: billingChoice === "same" },
    };

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          producerId: checkoutGroup.producerId,
          items: checkoutGroup.items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          })),
          notes: JSON.stringify(orderMeta),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error ?? "Erreur lors de la commande");
        return;
      }

      const producerName = checkoutGroup.producerName;
      setCart((prev) => prev.filter((i) => i.producerId !== checkoutGroup.producerId));
      setOrderSuccesses((prev) => [
        {
          orderNumber: data.order.orderNumber,
          producerName,
          orderId: data.order.id as string,
        },
        ...prev,
      ]);
      closeCheckout();
      setCartOpen(false);
    } catch {
      setCheckoutError("Impossible de passer la commande. Réessayez.");
    } finally {
      setCheckoutLoading(false);
    }
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
            <Package className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Catalogue produits</h1>
            <p className="text-sm text-gray-500">Parcourez et commandez des produits agricoles</p>
          </div>
        </div>

        {/* Cart button */}
        <button
          onClick={() => { setCheckoutStep("cart"); setCartOpen(true); }}
          className="relative flex items-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-semibold shadow-sm"
        >
          <ShoppingCart className="w-4 h-4" />
          Mon panier
          {cartCount > 0 && (
            <span className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full text-xs flex items-center justify-center font-bold shadow">
              {cartCount}
            </span>
          )}
        </button>
      </div>

      {/* Order success banners */}
      {orderSuccesses.map((o, i) => (
        <div
          key={i}
          className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-xl text-green-800"
        >
          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-bold">Commande {o.orderNumber} passée !</p>
            <p className="text-sm text-green-700">
              Auprès de {o.producerName} ·{" "}
              <Link href={`/dashboard/checkout/${o.orderId}`} className="underline font-semibold">
                Suivre &amp; payer →
              </Link>{" "}
              ou{" "}
              <Link href="/dashboard/orders" className="underline">
                toutes mes commandes
              </Link>
            </p>
          </div>
          <button
            onClick={() => setOrderSuccesses((prev) => prev.filter((_, j) => j !== i))}
            className="text-green-500 hover:text-green-700 flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Produit, producteur..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Product count */}
      {!loading && (
        <p className="text-sm text-gray-500">
          {totalProducts} produit{totalProducts > 1 ? "s" : ""} disponible{totalProducts > 1 ? "s" : ""}
          {search && ` pour "${search}"`}
        </p>
      )}

      {/* Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 overflow-hidden animate-pulse">
              <div className="h-36 bg-gray-100" />
              <div className="p-4 space-y-2.5">
                <div className="h-4 bg-gray-100 rounded w-3/4" />
                <div className="h-3 bg-gray-100 rounded w-1/2" />
                <div className="h-8 bg-gray-100 rounded mt-3" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl border border-gray-100">
          <Package className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-600 font-semibold">Aucun produit trouvé</p>
          {search && (
            <button
              onClick={() => setSearch("")}
              className="mt-3 text-sm text-green-600 hover:underline"
            >
              Effacer la recherche
            </button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map((product) => {
            const visual = getProductVisual(product.name);
            const qty = getCartQty(product.id);

            return (
              <div
                key={product.id}
                className="bg-white rounded-xl border border-gray-100 hover:border-green-200 hover:shadow-md transition-all overflow-hidden group flex flex-col"
              >
                {/* Visual */}
                <div
                  className={`h-36 bg-gradient-to-br ${visual.from} ${visual.to} flex items-center justify-center relative overflow-hidden flex-shrink-0`}
                >
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <>
                      <div className="absolute -bottom-3 -right-3 w-18 h-18 bg-white/20 rounded-full w-16 h-16" />
                      <span className="text-4xl relative z-10 group-hover:scale-110 transition-transform duration-300 drop-shadow-sm">
                        {visual.emoji}
                      </span>
                    </>
                  )}
                  {qty > 0 && (
                    <div className="absolute top-2 right-2 w-6 h-6 bg-green-600 rounded-full text-white text-xs flex items-center justify-center font-bold shadow">
                      {qty}
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="font-bold text-gray-900 text-sm group-hover:text-green-700 transition-colors leading-tight">
                      {product.name}
                    </h3>
                    <span className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded font-medium whitespace-nowrap flex-shrink-0">
                      {product.unit}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 text-xs text-gray-500 mb-2">
                    <MapPin className="w-3 h-3 flex-shrink-0" />
                    <span className="truncate">
                      {product.producer.name}
                      {product.producer.city ? ` · ${product.producer.city}` : ""}
                    </span>
                  </div>

                  {product.description && (
                    <p className="text-xs text-gray-400 line-clamp-2 mb-2 flex-1">
                      {product.description}
                    </p>
                  )}

                  <div className="mt-auto">
                    <div className="flex items-end justify-between mb-3">
                      <div>
                        <p className="text-base font-extrabold text-green-700">
                          {formatCurrency(Number(product.price))}
                        </p>
                        <p className="text-xs text-gray-400">/ {product.unit}</p>
                      </div>
                      <p className="text-xs text-gray-500">
                        Stock :{" "}
                        <span className="font-semibold text-gray-700">{product.stock}</span>
                      </p>
                    </div>

                    {qty === 0 ? (
                      <button
                        onClick={() => addToCart(product)}
                        className="w-full py-2 bg-green-600 text-white text-xs font-bold rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" /> Ajouter au panier
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(product.id, -1)}
                          className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5 text-gray-600" />
                        </button>
                        <span className="flex-1 text-center text-sm font-bold text-gray-900">
                          {qty} {product.unit}
                        </span>
                        <button
                          onClick={() => updateQuantity(product.id, 1)}
                          disabled={qty >= product.stock}
                          className="w-8 h-8 rounded-lg bg-green-600 text-white hover:bg-green-700 flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── CART / CHECKOUT DRAWER ──────────────────────────────────────── */}
      {cartOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/40 z-40 transition-opacity"
            onClick={() => {
              if (checkoutStep === "cart") {
                setCartOpen(false);
              } else {
                closeCheckout();
              }
            }}
          />

          {/* Drawer */}
          <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 shadow-2xl flex flex-col">

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
              <div className="flex items-center gap-2.5">
                {checkoutStep !== "cart" && (
                  <button
                    onClick={() =>
                      checkoutStep === "billing"
                        ? setCheckoutStep("delivery")
                        : closeCheckout()
                    }
                    className="p-1.5 rounded-md hover:bg-gray-100 transition-colors text-gray-500 mr-1"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <ShoppingCart className="w-5 h-5 text-green-600" />
                <h2 className="text-lg font-bold text-gray-900">
                  {checkoutStep === "cart"
                    ? "Mon panier"
                    : checkoutStep === "delivery"
                    ? "Infos de livraison"
                    : "Adresse de facturation"}
                </h2>
                {checkoutStep === "cart" && cartCount > 0 && (
                  <span className="bg-green-100 text-green-700 text-xs font-bold px-2 py-0.5 rounded-full">
                    {cartCount} article{cartCount > 1 ? "s" : ""}
                  </span>
                )}
              </div>
              <button
                onClick={() => {
                  closeCheckout();
                  setCartOpen(false);
                }}
                className="p-1.5 rounded-md hover:bg-gray-100 transition-colors text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Step bar (only during checkout steps) */}
            {checkoutStep !== "cart" && <StepBar step={checkoutStep} />}

            {/* ── STEP: CART ── */}
            {checkoutStep === "cart" && (
              <>
                <div className="flex-1 overflow-y-auto">
                  {cart.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full py-16 text-center px-6">
                      <ShoppingCart className="w-14 h-14 text-gray-200 mb-4" />
                      <p className="text-gray-600 font-semibold mb-1">Votre panier est vide</p>
                      <p className="text-gray-400 text-sm">Ajoutez des produits depuis le catalogue</p>
                      <button
                        onClick={() => setCartOpen(false)}
                        className="mt-6 px-5 py-2.5 bg-green-600 text-white font-semibold text-sm rounded-lg hover:bg-green-700 transition-colors"
                      >
                        Parcourir les produits
                      </button>
                    </div>
                  ) : (
                    <div className="p-4 space-y-5">
                      {cartGroups.map((group) => (
                        <div key={group.producerId} className="border border-gray-100 rounded-xl overflow-hidden">
                          {/* Producer header */}
                          <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-100">
                            <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold">Producteur</p>
                            <p className="font-bold text-gray-900 text-sm mt-0.5">{group.producerName}</p>
                          </div>

                          {/* Items */}
                          <div className="divide-y divide-gray-50">
                            {group.items.map((item) => (
                              <div key={item.productId} className="px-4 py-3 flex items-center gap-3">
                                <div className="flex-1 min-w-0">
                                  <p className="font-semibold text-gray-900 text-sm truncate">{item.name}</p>
                                  <p className="text-xs text-gray-400 mt-0.5">
                                    {formatCurrency(item.price)} / {item.unit}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 flex-shrink-0">
                                  <button
                                    onClick={() => updateQuantity(item.productId, -1)}
                                    className="w-6 h-6 rounded bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
                                  >
                                    <Minus className="w-3 h-3 text-gray-600" />
                                  </button>
                                  <span className="text-sm font-bold w-7 text-center text-gray-900">
                                    {item.quantity}
                                  </span>
                                  <button
                                    onClick={() => updateQuantity(item.productId, 1)}
                                    disabled={item.quantity >= item.stock}
                                    className="w-6 h-6 rounded bg-green-100 text-green-700 hover:bg-green-200 flex items-center justify-center transition-colors disabled:opacity-40"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                  <button
                                    onClick={() => removeFromCart(item.productId)}
                                    className="w-6 h-6 rounded hover:bg-red-50 text-gray-300 hover:text-red-400 flex items-center justify-center transition-colors ml-0.5"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Totals + checkout button */}
                          <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 space-y-1.5">
                            <div className="flex justify-between text-xs text-gray-500">
                              <span>Sous-total</span>
                              <span>{formatCurrency(group.subtotal)}</span>
                            </div>
                            <div className="flex justify-between text-xs text-gray-500">
                              <span>Commission plateforme (5%)</span>
                              <span>{formatCurrency(group.commission)}</span>
                            </div>
                            <div className="flex justify-between text-sm font-bold text-gray-900 pt-1.5 border-t border-gray-200 mt-1">
                              <span>Total commande</span>
                              <span className="text-green-700">{formatCurrency(group.total)}</span>
                            </div>
                            <button
                              onClick={() => openCheckout(group)}
                              className="w-full mt-3 py-2.5 bg-green-600 text-white text-sm font-bold rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                            >
                              Commander auprès de {group.producerName}
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {cart.length > 0 && (
                  <div className="border-t border-gray-100 px-5 py-4 flex-shrink-0">
                    <button
                      onClick={() => setCart([])}
                      className="text-xs text-gray-400 hover:text-red-500 transition-colors"
                    >
                      Vider le panier
                    </button>
                  </div>
                )}
              </>
            )}

            {/* ── STEP: DELIVERY INFO ── */}
            {checkoutStep === "delivery" && checkoutGroup && (
              <>
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {/* Order summary mini */}
                  <div className="bg-green-50 border border-green-100 rounded-lg px-4 py-3 text-sm">
                    <p className="font-semibold text-green-800">{checkoutGroup.producerName}</p>
                    <p className="text-green-700 text-xs mt-0.5">
                      {checkoutGroup.items.length} article{checkoutGroup.items.length > 1 ? "s" : ""} ·{" "}
                      <strong>{formatCurrency(checkoutGroup.total)}</strong>
                    </p>
                  </div>

                  <p className="text-sm text-gray-600">
                    Renseignez les informations du destinataire pour la livraison.
                    {(delivery.address || delivery.phone) && (
                      <span className="ml-1 text-green-600 font-medium">
                        (pré-rempli depuis votre profil)
                      </span>
                    )}
                  </p>

                  {checkoutError && (
                    <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 text-sm">
                      {checkoutError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                        Prénom *
                      </label>
                      <input
                        value={delivery.firstName}
                        onChange={(e) => setDelivery((d) => ({ ...d, firstName: e.target.value }))}
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                        placeholder="Jean"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                        Nom *
                      </label>
                      <input
                        value={delivery.lastName}
                        onChange={(e) => setDelivery((d) => ({ ...d, lastName: e.target.value }))}
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                        placeholder="Mbemba"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                      Téléphone *
                    </label>
                    <input
                      value={delivery.phone}
                      onChange={(e) => setDelivery((d) => ({ ...d, phone: e.target.value }))}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                      placeholder="+242 06 000 00 00"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                      Adresse de livraison *
                    </label>
                    <input
                      value={delivery.address}
                      onChange={(e) => setDelivery((d) => ({ ...d, address: e.target.value }))}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                      placeholder="Rue, quartier, numéro..."
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                      Ville *
                    </label>
                    <input
                      value={delivery.city}
                      onChange={(e) => setDelivery((d) => ({ ...d, city: e.target.value }))}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                      placeholder="Brazzaville"
                    />
                  </div>
                </div>

                <div className="border-t border-gray-100 px-5 py-4 flex-shrink-0">
                  <button
                    onClick={() => { setCheckoutError(null); setCheckoutStep("billing"); }}
                    disabled={!deliveryValid()}
                    className="w-full py-3 bg-green-600 text-white text-sm font-bold rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    Continuer vers la facturation <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}

            {/* ── STEP: BILLING ADDRESS ── */}
            {checkoutStep === "billing" && checkoutGroup && (
              <>
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  <p className="text-sm text-gray-600">
                    Choisissez l&apos;adresse de facturation pour cette commande.
                  </p>

                  {checkoutError && (
                    <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 text-sm">
                      {checkoutError}
                    </div>
                  )}

                  {/* Choice */}
                  <div className="space-y-2">
                    <button
                      onClick={() => setBillingChoice("same")}
                      className={`w-full flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                        billingChoice === "same"
                          ? "border-green-500 bg-green-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${billingChoice === "same" ? "border-green-500 bg-green-500" : "border-gray-300"}`}>
                        {billingChoice === "same" && <div className="w-full h-full rounded-full bg-white scale-50" />}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">Même adresse que la livraison</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {delivery.firstName} {delivery.lastName} · {delivery.address}, {delivery.city}
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => setBillingChoice("different")}
                      className={`w-full flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                        billingChoice === "different"
                          ? "border-green-500 bg-green-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${billingChoice === "different" ? "border-green-500 bg-green-500" : "border-gray-300"}`}>
                        {billingChoice === "different" && <div className="w-full h-full rounded-full bg-white scale-50" />}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">Utiliser une adresse différente</p>
                        <p className="text-xs text-gray-500 mt-0.5">Je renseigne une adresse de facturation distincte</p>
                      </div>
                    </button>
                  </div>

                  {/* Different billing form */}
                  {billingChoice === "different" && (
                    <div className="space-y-3 pt-1">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                            Prénom *
                          </label>
                          <input
                            value={billing.firstName}
                            onChange={(e) => setBilling((b) => ({ ...b, firstName: e.target.value }))}
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="Prénom"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                            Nom *
                          </label>
                          <input
                            value={billing.lastName}
                            onChange={(e) => setBilling((b) => ({ ...b, lastName: e.target.value }))}
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="Nom"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                          Adresse *
                        </label>
                        <input
                          value={billing.address}
                          onChange={(e) => setBilling((b) => ({ ...b, address: e.target.value }))}
                          className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                          placeholder="Rue, quartier..."
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                          Ville *
                        </label>
                        <input
                          value={billing.city}
                          onChange={(e) => setBilling((b) => ({ ...b, city: e.target.value }))}
                          className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                          placeholder="Pointe-Noire"
                        />
                      </div>
                    </div>
                  )}

                  {/* Order summary */}
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 space-y-1.5">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                      Récapitulatif
                    </p>
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>Sous-total</span>
                      <span>{formatCurrency(checkoutGroup.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>Commission (5%)</span>
                      <span>{formatCurrency(checkoutGroup.commission)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-bold text-gray-900 pt-2 border-t border-gray-200">
                      <span>Total</span>
                      <span className="text-green-700">{formatCurrency(checkoutGroup.total)}</span>
                    </div>
                  </div>

                  {/* Delivery recap */}
                  <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg border border-blue-100 text-sm">
                    <Truck className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-blue-800">
                        {delivery.firstName} {delivery.lastName}
                      </p>
                      <p className="text-blue-600 text-xs">{delivery.address}, {delivery.city}</p>
                      <p className="text-blue-600 text-xs">{delivery.phone}</p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-100 px-5 py-4 flex-shrink-0">
                  <button
                    onClick={submitOrder}
                    disabled={checkoutLoading || !billingValid()}
                    className="w-full py-3 bg-green-600 text-white text-sm font-bold rounded-lg hover:bg-green-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {checkoutLoading ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Traitement...</>
                    ) : (
                      <><User className="w-4 h-4" /> Confirmer la commande</>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
