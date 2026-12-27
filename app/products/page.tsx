import { prisma } from "@/lib/prisma";
import { LandingNavbar } from "@/components/landing/navbar";
import { LandingFooter } from "@/components/landing/footer";
import { PriceBoard } from "@/components/products/price-board";
import Link from "next/link";
import { Package, Search } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Produits disponibles — Agrilink Congo",
  description: "Parcourez les produits agricoles disponibles sur Agrilink Congo",
};

interface SearchParams {
  search?: string;
  unit?: string;
  page?: string;
}

export default async function ProductsPage(props: { searchParams: Promise<SearchParams> }) {
  const searchParams = await props.searchParams;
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
    <div className="min-h-screen">
      <LandingNavbar />

      {/* Header */}
      <div className="border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div>
              <h1 className="text-6xl leading-none text-ink mb-3">Mercuriale</h1>
              <p className="text-gray-500">
                {total} produit{total > 1 ? "s" : ""} en vente
                {search && ` pour "${search}"`}
              </p>
            </div>
            <Link
              href="/auth/register"
              className="btn-main inline-flex items-center gap-2 px-5 py-2.5 font-semibold text-sm rounded-lg"
            >
              Créer un compte pour commander
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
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
            className="btn-main px-5 py-2.5 rounded-lg text-sm font-semibold"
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
              className="btn-main inline-flex items-center gap-2 px-5 py-2.5 font-semibold text-sm rounded-lg"
            >
              Voir tous les produits
            </a>
          </div>
        ) : (
          <PriceBoard products={products} detailed />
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

      </div>

      <LandingFooter />
    </div>
  );
}
