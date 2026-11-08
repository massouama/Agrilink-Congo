import { prisma } from "@/lib/prisma";
import { LandingNavbar } from "@/components/landing/navbar";
import Link from "next/link";
import { MapPin, Package, ArrowRight, Search } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { Metadata } from "next";

function getProductVisual(name: string): { emoji: string; from: string; to: string } {
  const n = name.toLowerCase();
  if (n.includes("manioc") || n.includes("cassave")) return { emoji: "🌿", from: "from-lime-100", to: "to-green-200" };
  if (n.includes("banane") || n.includes("plantain")) return { emoji: "🍌", from: "from-yellow-100", to: "to-amber-200" };
  if (n.includes("tomate")) return { emoji: "🍅", from: "from-red-100", to: "to-rose-200" };
  if (n.includes("maïs") || n.includes("mais")) return { emoji: "🌽", from: "from-yellow-100", to: "to-orange-200" };
  if (n.includes("poisson") || n.includes("tilapia") || n.includes("capitaine") || n.includes("sardine"))
    return { emoji: "🐟", from: "from-blue-100", to: "to-cyan-200" };
  if (n.includes("poulet") || n.includes("volaille")) return { emoji: "🐓", from: "from-amber-100", to: "to-orange-200" };
  if (n.includes("bœuf") || n.includes("viande") || n.includes("mouton")) return { emoji: "🥩", from: "from-red-100", to: "to-orange-100" };
  if (n.includes("arachide") || n.includes("cacahuète")) return { emoji: "🥜", from: "from-amber-100", to: "to-yellow-200" };
  if (n.includes("igname") || n.includes("patate")) return { emoji: "🥔", from: "from-orange-100", to: "to-amber-200" };
  if (n.includes("oignon") || n.includes("ail")) return { emoji: "🧅", from: "from-purple-50", to: "to-pink-100" };
  if (n.includes("piment") || n.includes("poivron")) return { emoji: "🌶️", from: "from-red-100", to: "to-red-200" };
  if (n.includes("avocat")) return { emoji: "🥑", from: "from-green-100", to: "to-emerald-200" };
  if (n.includes("mangue")) return { emoji: "🥭", from: "from-orange-100", to: "to-yellow-200" };
  if (n.includes("ananas")) return { emoji: "🍍", from: "from-yellow-100", to: "to-green-100" };
  if (n.includes("café")) return { emoji: "☕", from: "from-amber-200", to: "to-stone-300" };
  if (n.includes("cacao") || n.includes("chocolat")) return { emoji: "🍫", from: "from-amber-200", to: "to-orange-300" };
  if (n.includes("haricot") || n.includes("niébé")) return { emoji: "🫘", from: "from-green-100", to: "to-teal-100" };
  if (n.includes("feuille") || n.includes("légume")) return { emoji: "🥬", from: "from-green-100", to: "to-emerald-100" };
  if (n.includes("huile") || n.includes("palme")) return { emoji: "🫙", from: "from-amber-100", to: "to-yellow-200" };
  if (n.includes("riz")) return { emoji: "🍚", from: "from-stone-50", to: "to-gray-100" };
  return { emoji: "🌾", from: "from-green-50", to: "to-emerald-100" };
}

export const metadata: Metadata = {
  title: "Produits disponibles — Agrilink Congo",
  description: "Parcourez les produits agricoles disponibles sur Agrilink Congo",
};

interface SearchParams {
  search?: string;
  unit?: string;
  page?: string;
}

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const search = searchParams.search;
  const unit = searchParams.unit;
  const page = parseInt(searchParams.page ?? "1");
  const limit = 12;

  const where = {
    status: "PUBLISHED" as const,
    stock: { gt: 0 },
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { description: { contains: search, mode: "insensitive" as const } },
        { producer: { name: { contains: search, mode: "insensitive" as const } } },
      ],
    }),
    ...(unit && { unit }),
  };

  const [products, total, units] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { producer: { select: { name: true, city: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
    prisma.product.findMany({
      where: { status: "PUBLISHED" },
      select: { unit: true },
      distinct: ["unit"],
    }),
  ]);

  const totalPages = Math.ceil(total / limit);
  const uniqueUnits = units.map((u) => u.unit);

  return (
    <div className="min-h-screen bg-gray-50">
      <LandingNavbar />

      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div>
              <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Produits disponibles</h1>
              <p className="text-gray-500">
                {total} produit{total > 1 ? "s" : ""} trouvé{total > 1 ? "s" : ""}
                {search && ` pour "${search}"`}
              </p>
            </div>
            <Link
              href="/auth/register"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white font-semibold text-sm rounded-lg hover:bg-green-700 transition-colors"
            >
              Commander un produit <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <form method="GET" className="flex flex-wrap gap-3 mb-8">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder="Rechercher un produit, producteur..."
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
            />
          </div>
          {uniqueUnits.length > 0 && (
            <select
              name="unit"
              defaultValue={unit ?? ""}
              className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
            >
              <option value="">Toutes les unités</option>
              {uniqueUnits.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          )}
          <button
            type="submit"
            className="px-5 py-2.5 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors"
          >
            Filtrer
          </button>
          {(search || unit) && (
            <a
              href="/products"
              className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-lg text-sm font-semibold hover:bg-gray-200 transition-colors"
            >
              Réinitialiser
            </a>
          )}
        </form>

        {/* Product grid */}
        {products.length === 0 ? (
          <div className="text-center py-20">
            <Package className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h2 className="text-lg font-bold text-gray-900 mb-2">Aucun produit trouvé</h2>
            <p className="text-gray-500 text-sm mb-6">Essayez d'autres termes de recherche</p>
            <a
              href="/products"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white font-semibold text-sm rounded-lg hover:bg-green-700 transition-colors"
            >
              Voir tous les produits
            </a>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {products.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-xl border border-gray-100 hover:border-green-200 hover:shadow-md transition-all overflow-hidden group"
              >
                {/* Product visual */}
                {(() => {
                  const visual = getProductVisual(product.name);
                  return (
                    <div className={`h-40 bg-gradient-to-br ${visual.from} ${visual.to} flex items-center justify-center relative overflow-hidden`}>
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <>
                          <div className="absolute -bottom-3 -right-3 w-20 h-20 bg-white/20 rounded-full" />
                          <div className="absolute -top-2 -left-2 w-14 h-14 bg-white/20 rounded-full" />
                          <span className="text-5xl drop-shadow-sm group-hover:scale-110 transition-transform duration-300 relative z-10">
                            {visual.emoji}
                          </span>
                        </>
                      )}
                    </div>
                  );
                })()}

                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <h3 className="font-bold text-gray-900 text-sm group-hover:text-green-700 transition-colors">
                      {product.name}
                    </h3>
                    <span className="text-xs bg-green-50 text-green-700 font-semibold px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0">
                      {product.unit}
                    </span>
                  </div>

                  {product.description && (
                    <p className="text-xs text-gray-500 mb-2 line-clamp-2">{product.description}</p>
                  )}

                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-base font-extrabold text-green-700">
                        {formatCurrency(Number(product.price))}
                      </p>
                      <p className="text-xs text-gray-400">par {product.unit}</p>
                    </div>
                    <div className="text-xs text-right">
                      <p className="text-gray-700 font-medium">{product.producer.name}</p>
                      {product.producer.city && (
                        <p className="text-gray-400 flex items-center gap-0.5 justify-end">
                          <MapPin className="w-3 h-3" />
                          {product.producer.city}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                    <span className="text-xs text-gray-500">
                      <span className="font-semibold text-gray-700">{product.stock}</span> {product.unit} dispo.
                    </span>
                    <Link
                      href="/auth/register"
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Commander
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-10">
            <p className="text-sm text-gray-500">
              Page {page} sur {totalPages} — {total} produit{total > 1 ? "s" : ""}
            </p>
            <div className="flex gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <a
                  key={p}
                  href={`?${new URLSearchParams({ ...searchParams, page: String(p) }).toString()}`}
                  className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                    p === page
                      ? "bg-green-600 text-white"
                      : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  {p}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* CTA */}
        <div className="mt-16 bg-green-700 rounded-2xl p-8 text-center">
          <h3 className="text-2xl font-extrabold text-white mb-3">
            Prêt à commander ?
          </h3>
          <p className="text-green-200 mb-6 max-w-md mx-auto text-sm">
            Créez votre compte gratuitement pour accéder à toutes les fonctionnalités de la plateforme
            et passer vos commandes en toute sécurité.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/auth/register"
              className="inline-flex items-center gap-2 px-6 py-3 bg-white text-green-700 font-bold rounded-xl hover:bg-green-50 transition-colors"
            >
              Créer un compte gratuit <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-2 px-6 py-3 bg-white/15 text-white font-semibold rounded-xl hover:bg-white/25 transition-colors border border-white/30"
            >
              Se connecter
            </Link>
          </div>
        </div>
      </div>

      {/* Footer simple */}
      <footer className="border-t border-gray-200 bg-white mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-500">
          <Link href="/" className="font-semibold text-gray-700 hover:text-green-700 transition-colors">
            ← Retour à l'accueil
          </Link>
          <p>© {new Date().getFullYear()} Agrilink Congo</p>
        </div>
      </footer>
    </div>
  );
}
