import { prisma } from "@/lib/prisma";
import { LandingNavbar } from "@/components/landing/navbar";
import Link from "next/link";
import {
  ArrowRight,
  Leaf,
  Users,
  ShoppingCart,
  Truck,
  FileText,
  MapPin,
  Phone,
  Mail,
  CheckCircle,
  Star,
  TrendingUp,
  Shield,
  Zap,
  Package,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

// Maps a product name to a relevant emoji + gradient for visual display
function getProductVisual(name: string): { emoji: string; from: string; to: string } {
  const n = name.toLowerCase();
  if (n.includes("manioc") || n.includes("cassave") || n.includes("tapioca"))
    return { emoji: "🌿", from: "from-lime-100", to: "to-green-200" };
  if (n.includes("banane") || n.includes("plantain"))
    return { emoji: "🍌", from: "from-yellow-100", to: "to-amber-200" };
  if (n.includes("tomate"))
    return { emoji: "🍅", from: "from-red-100", to: "to-rose-200" };
  if (n.includes("maïs") || n.includes("mais") || n.includes("corn"))
    return { emoji: "🌽", from: "from-yellow-100", to: "to-orange-200" };
  if (n.includes("poisson") || n.includes("tilapia") || n.includes("capitaine") || n.includes("sardine"))
    return { emoji: "🐟", from: "from-blue-100", to: "to-cyan-200" };
  if (n.includes("poulet") || n.includes("volaille") || n.includes("dindon"))
    return { emoji: "🐓", from: "from-amber-100", to: "to-orange-200" };
  if (n.includes("bœuf") || n.includes("viande") || n.includes("mouton") || n.includes("chèvre"))
    return { emoji: "🥩", from: "from-red-100", to: "to-orange-100" };
  if (n.includes("arachide") || n.includes("cacahuète"))
    return { emoji: "🥜", from: "from-amber-100", to: "to-yellow-200" };
  if (n.includes("igname") || n.includes("patate") || n.includes("pomme de terre"))
    return { emoji: "🥔", from: "from-orange-100", to: "to-amber-200" };
  if (n.includes("oignon") || n.includes("ail"))
    return { emoji: "🧅", from: "from-purple-50", to: "to-pink-100" };
  if (n.includes("piment") || n.includes("poivron"))
    return { emoji: "🌶️", from: "from-red-100", to: "to-red-200" };
  if (n.includes("avocat"))
    return { emoji: "🥑", from: "from-green-100", to: "to-emerald-200" };
  if (n.includes("mangue"))
    return { emoji: "🥭", from: "from-orange-100", to: "to-yellow-200" };
  if (n.includes("ananas"))
    return { emoji: "🍍", from: "from-yellow-100", to: "to-green-100" };
  if (n.includes("café"))
    return { emoji: "☕", from: "from-amber-200", to: "to-stone-300" };
  if (n.includes("cacao") || n.includes("chocolat"))
    return { emoji: "🍫", from: "from-amber-200", to: "to-orange-300" };
  if (n.includes("haricot") || n.includes("niébé"))
    return { emoji: "🫘", from: "from-green-100", to: "to-teal-100" };
  if (n.includes("feuille") || n.includes("légume"))
    return { emoji: "🥬", from: "from-green-100", to: "to-emerald-100" };
  if (n.includes("huile") || n.includes("palme"))
    return { emoji: "🫙", from: "from-amber-100", to: "to-yellow-200" };
  if (n.includes("riz"))
    return { emoji: "🍚", from: "from-stone-50", to: "to-gray-100" };
  // default
  return { emoji: "🌾", from: "from-green-50", to: "to-emerald-100" };
}

export default async function LandingPage() {
  const [products, productCount, producerCount, orderCount] = await Promise.all([
    prisma.product.findMany({
      where: { status: "PUBLISHED", stock: { gt: 0 } },
      include: { producer: { select: { name: true, city: true } } },
      take: 6,
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.count({ where: { status: "PUBLISHED" } }),
    prisma.user.count({ where: { role: "PRODUCER", status: "ACTIVE" } }),
    prisma.order.count({ where: { status: { not: "DRAFT" } } }),
  ]);

  return (
    <div className="min-h-screen bg-white">
      <LandingNavbar />

      {/* ───── HERO ───── */}
      <section id="accueil" className="relative overflow-hidden bg-gradient-to-br from-green-700 via-green-600 to-emerald-500">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-20 w-96 h-96 bg-white rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/20 rounded-full text-white/90 text-sm font-medium mb-6">
              <Leaf className="w-4 h-4" />
              Plateforme agricole digitale du Congo
            </div>
            <h1 className="text-4xl lg:text-5xl xl:text-6xl font-extrabold text-white leading-tight mb-6">
              Connectons les{" "}
              <span className="text-green-200">agriculteurs</span>{" "}
              congolais aux marchés
            </h1>
            <p className="text-lg lg:text-xl text-green-100 mb-10 leading-relaxed max-w-2xl">
              Agrilink Congo est la première plateforme numérique qui met en relation directe les producteurs agricoles,
              les clients et les transporteurs au Congo. Simplifiez vos échanges, sécurisez vos paiements et
              développez votre activité.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/auth/register"
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-white text-green-700 font-bold rounded-xl hover:bg-green-50 transition-colors shadow-lg"
              >
                Commencer maintenant
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/products"
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-white/15 text-white font-semibold rounded-xl hover:bg-white/25 transition-colors border border-white/30"
              >
                Voir les produits
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ───── STATS ───── */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-3 divide-x divide-gray-100">
            {[
              { value: `${productCount}+`, label: "Produits disponibles" },
              { value: `${producerCount}+`, label: "Producteurs actifs" },
              { value: `${orderCount}+`, label: "Commandes traitées" },
            ].map((stat) => (
              <div key={stat.label} className="py-8 px-6 text-center">
                <div className="text-3xl font-extrabold text-green-700 mb-1">{stat.value}</div>
                <div className="text-sm text-gray-500 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───── À PROPOS ───── */}
      <section id="a-propos" className="py-20 lg:py-28 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <p className="text-green-700 font-semibold text-sm uppercase tracking-widest mb-3">À propos</p>
              <h2 className="text-3xl lg:text-4xl font-extrabold text-gray-900 mb-6 leading-tight">
                Digitaliser l'agriculture congolaise pour mieux nourrir le pays
              </h2>
              <p className="text-gray-600 leading-relaxed mb-6">
                Agrilink Congo est née d'un constat simple : les producteurs agricoles congolais peinent à trouver des
                débouchés stables pour leurs récoltes, tandis que les clients professionnels manquent de visibilité sur
                l'offre locale. Notre plateforme comble ce fossé grâce à la technologie.
              </p>
              <p className="text-gray-600 leading-relaxed mb-8">
                Nous couvrons l'ensemble de la chaîne de valeur agricole : de la mise en vente des produits à la
                livraison finale, en passant par la gestion des commandes, la facturation automatique et le suivi
                des paiements en temps réel.
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  "Transactions sécurisées",
                  "Facturation automatique",
                  "Suivi en temps réel",
                  "Support dédié",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2.5 text-sm text-gray-700 font-medium">
                    <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            {/* Values cards */}
            <div className="grid grid-cols-2 gap-4">
              {[
                {
                  icon: <Shield className="w-6 h-6 text-green-600" />,
                  title: "Confiance",
                  desc: "Vérification des comptes et transactions sécurisées pour tous les acteurs.",
                },
                {
                  icon: <Zap className="w-6 h-6 text-green-600" />,
                  title: "Rapidité",
                  desc: "Commande passée et confirmée en quelques clics, livraison organisée immédiatement.",
                },
                {
                  icon: <TrendingUp className="w-6 h-6 text-green-600" />,
                  title: "Croissance",
                  desc: "Des outils de gestion pour développer votre activité agricole durablement.",
                },
                {
                  icon: <Users className="w-6 h-6 text-green-600" />,
                  title: "Communauté",
                  desc: "Un réseau solide d'acteurs engagés pour l'agriculture congolaise.",
                },
              ].map((card) => (
                <div key={card.title} className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
                  <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center mb-3">
                    {card.icon}
                  </div>
                  <h3 className="font-bold text-gray-900 mb-1">{card.title}</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ───── SERVICES ───── */}
      <section id="services" className="py-20 lg:py-28 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-green-700 font-semibold text-sm uppercase tracking-widest mb-3">Nos services</p>
            <h2 className="text-3xl lg:text-4xl font-extrabold text-gray-900 mb-4">
              Une solution pour chaque acteur de la filière
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto">
              Que vous soyez producteur, client ou transporteur, Agrilink Congo propose des outils adaptés
              à vos besoins spécifiques.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Producteurs */}
            <div className="rounded-2xl border border-green-100 bg-gradient-to-b from-green-50 to-white p-8">
              <div className="w-12 h-12 bg-green-600 rounded-xl flex items-center justify-center mb-5">
                <Leaf className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Pour les producteurs</h3>
              <p className="text-gray-600 text-sm mb-5 leading-relaxed">
                Publiez vos produits, gérez vos stocks, recevez des commandes et suivez vos paiements
                depuis un seul espace de travail.
              </p>
              <ul className="space-y-2.5">
                {[
                  "Mise en vente simplifiée",
                  "Gestion des commandes",
                  "Facturation automatique",
                  "Suivi des paiements",
                  "Tableau de bord analytique",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-sm text-gray-700">
                    <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Clients */}
            <div className="rounded-2xl border border-blue-100 bg-gradient-to-b from-blue-50 to-white p-8">
              <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center mb-5">
                <ShoppingCart className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Pour les clients</h3>
              <p className="text-gray-600 text-sm mb-5 leading-relaxed">
                Restaurants, hôtels, distributeurs ou particuliers — parcourez le catalogue, passez vos commandes en toute confiance
                et bénéficiez d'un suivi complet de bout en bout.
              </p>
              <ul className="space-y-2.5">
                {[
                  "Catalogue de produits",
                  "Commande en ligne sécurisée",
                  "Suivi de livraison",
                  "Historique des achats",
                  "Paiement multi-méthodes",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-sm text-gray-700">
                    <CheckCircle className="w-4 h-4 text-blue-500 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Transporteurs */}
            <div className="rounded-2xl border border-orange-100 bg-gradient-to-b from-orange-50 to-white p-8">
              <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center mb-5">
                <Truck className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Pour les transporteurs</h3>
              <p className="text-gray-600 text-sm mb-5 leading-relaxed">
                Recevez des missions de livraison, optimisez vos tournées et gérez vos interventions
                directement depuis la plateforme.
              </p>
              <ul className="space-y-2.5">
                {[
                  "Missions de livraison",
                  "Suivi des itinéraires",
                  "Gestion des statuts",
                  "Communication avec les parties",
                  "Historique des livraisons",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-sm text-gray-700">
                    <CheckCircle className="w-4 h-4 text-orange-500 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ───── SECTEURS ───── */}
      <section id="secteurs" className="py-20 lg:py-28 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-green-700 font-semibold text-sm uppercase tracking-widest mb-3">Domaines & secteurs</p>
            <h2 className="text-3xl lg:text-4xl font-extrabold text-gray-900 mb-4">
              Tous les secteurs agricoles couverts
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto">
              De la culture vivrière à l'aquaculture, notre plateforme accompagne l'ensemble des
              filières agricoles de la République du Congo.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {[
              { emoji: "🌾", title: "Agriculture vivrière", desc: "Manioc, maïs, igname, plantain" },
              { emoji: "🥬", title: "Maraîchage", desc: "Légumes, feuilles, tubercules" },
              { emoji: "🐄", title: "Élevage", desc: "Bovins, ovins, caprins, porcins" },
              { emoji: "🐟", title: "Pêche & Aquaculture", desc: "Poissons, crevettes, produits lacustres" },
              { emoji: "🌺", title: "Cultures de rente", desc: "Café, cacao, palmier à huile" },
              { emoji: "🍌", title: "Fruits tropicaux", desc: "Bananes, mangues, avocats, ananas" },
              { emoji: "🐔", title: "Aviculture", desc: "Poulets, dindes, œufs de ferme" },
              { emoji: "🥜", title: "Légumineuses", desc: "Arachides, soja, niébé, haricots" },
            ].map((sector) => (
              <div
                key={sector.title}
                className="bg-white rounded-xl p-5 border border-gray-100 hover:border-green-200 hover:shadow-md transition-all group"
              >
                <div className="text-3xl mb-3">{sector.emoji}</div>
                <h3 className="font-bold text-gray-900 text-sm mb-1 group-hover:text-green-700 transition-colors">
                  {sector.title}
                </h3>
                <p className="text-xs text-gray-500">{sector.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───── PRODUITS DISPONIBLES ───── */}
      <section id="produits" className="py-20 lg:py-28 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-12">
            <div>
              <p className="text-green-700 font-semibold text-sm uppercase tracking-widest mb-3">Produits disponibles</p>
              <h2 className="text-3xl lg:text-4xl font-extrabold text-gray-900">
                Des produits frais du Congo
              </h2>
            </div>
            <Link
              href="/products"
              className="hidden sm:inline-flex items-center gap-2 text-green-700 font-semibold text-sm hover:gap-3 transition-all"
            >
              Voir tous les produits <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {products.length === 0 ? (
            <div className="text-center py-16 bg-gray-50 rounded-2xl">
              <Package className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 font-medium">Aucun produit disponible pour le moment</p>
              <p className="text-gray-400 text-sm mt-1">Revenez bientôt !</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="bg-white rounded-xl border border-gray-100 hover:border-green-200 hover:shadow-lg transition-all overflow-hidden group"
                >
                  {/* Product visual */}
                  {(() => {
                    const visual = getProductVisual(product.name);
                    return (
                      <div className={`h-44 bg-gradient-to-br ${visual.from} ${visual.to} flex items-center justify-center relative overflow-hidden`}>
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <>
                            {/* Decorative background circle */}
                            <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-white/20 rounded-full" />
                            <div className="absolute -top-3 -left-3 w-16 h-16 bg-white/20 rounded-full" />
                            <span className="text-6xl drop-shadow-sm group-hover:scale-110 transition-transform duration-300 relative z-10">
                              {visual.emoji}
                            </span>
                          </>
                        )}
                      </div>
                    );
                  })()}
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-bold text-gray-900 group-hover:text-green-700 transition-colors">
                        {product.name}
                      </h3>
                      <span className="text-xs bg-green-50 text-green-700 font-semibold px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0">
                        {product.unit}
                      </span>
                    </div>
                    {product.description && (
                      <p className="text-sm text-gray-500 mb-3 line-clamp-2">{product.description}</p>
                    )}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-lg font-extrabold text-green-700">
                          {formatCurrency(Number(product.price))}
                        </p>
                        <p className="text-xs text-gray-400">par {product.unit}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500 font-medium">{product.producer.name}</p>
                        {product.producer.city && (
                          <p className="text-xs text-gray-400 flex items-center gap-0.5 justify-end mt-0.5">
                            <MapPin className="w-3 h-3" />
                            {product.producer.city}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-gray-50 flex items-center justify-between">
                      <span className="text-xs text-gray-500">
                        Stock : <span className="font-semibold text-gray-700">{product.stock} {product.unit}</span>
                      </span>
                      <Link
                        href="/auth/register"
                        className="text-xs text-green-600 font-semibold hover:underline"
                      >
                        Commander →
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="text-center mt-8 sm:hidden">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-5 py-2.5 border border-green-600 text-green-700 font-semibold text-sm rounded-lg hover:bg-green-50 transition-colors"
            >
              Voir tous les produits <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ───── COMMENT ÇA MARCHE ───── */}
      <section id="comment-ca-marche" className="py-20 lg:py-28 bg-green-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-green-300 font-semibold text-sm uppercase tracking-widest mb-3">Fonctionnement</p>
            <h2 className="text-3xl lg:text-4xl font-extrabold text-white mb-4">
              Commencez en quelques minutes
            </h2>
            <p className="text-green-200 max-w-2xl mx-auto">
              Un processus simple et guidé pour rejoindre la communauté Agrilink Congo.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: "01",
                title: "Créez votre compte",
                desc: "Inscrivez-vous gratuitement en choisissant votre profil : client, producteur ou transporteur.",
                icon: <Users className="w-6 h-6" />,
              },
              {
                step: "02",
                title: "Parcourez ou publiez",
                desc: "Explorez les produits disponibles ou publiez votre offre sur la plateforme.",
                icon: <Package className="w-6 h-6" />,
              },
              {
                step: "03",
                title: "Passez votre commande",
                desc: "Sélectionnez vos produits, confirmez la commande et choisissez le mode de paiement.",
                icon: <ShoppingCart className="w-6 h-6" />,
              },
              {
                step: "04",
                title: "Recevez votre livraison",
                desc: "Suivez votre commande en temps réel jusqu'à la livraison à votre adresse.",
                icon: <Truck className="w-6 h-6" />,
              },
            ].map((item, i) => (
              <div key={item.step} className="relative group/step">
                {i < 3 && (
                  <div className="hidden lg:block absolute top-8 left-full w-full h-0.5 bg-green-500 z-0 -translate-x-6" />
                )}
                <div className="relative bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 z-10 transition-all duration-300 group-hover/step:bg-white/20 group-hover/step:border-white/50 group-hover/step:-translate-y-2 group-hover/step:shadow-2xl group-hover/step:shadow-green-900/30 cursor-default">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-4xl font-extrabold text-green-300/60 transition-colors group-hover/step:text-green-200/80">
                      {item.step}
                    </span>
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center text-white transition-all duration-300 group-hover/step:bg-white group-hover/step:text-green-700 group-hover/step:scale-110">
                      {item.icon}
                    </div>
                  </div>
                  <h3 className="font-bold text-white mb-2 transition-colors group-hover/step:text-green-100">
                    {item.title}
                  </h3>
                  <p className="text-green-200 text-sm leading-relaxed transition-colors group-hover/step:text-green-100">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link
              href="/auth/register"
              className="inline-flex items-center gap-2 px-7 py-4 bg-white text-green-700 font-bold rounded-xl hover:bg-green-50 transition-colors shadow-lg text-base"
            >
              Rejoindre la plateforme <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ───── FAQ ───── */}
      <section id="faq" className="py-20 lg:py-28 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-green-700 font-semibold text-sm uppercase tracking-widest mb-3">FAQ</p>
            <h2 className="text-3xl lg:text-4xl font-extrabold text-gray-900">
              Questions fréquentes
            </h2>
          </div>

          <div className="space-y-3">
            {[
              {
                q: "L'inscription est-elle gratuite ?",
                a: "Oui, l'inscription sur Agrilink Congo est entièrement gratuite pour tous les types d'utilisateurs (clients, producteurs et transporteurs). Seule une petite commission sur les transactions peut s'appliquer pour les producteurs.",
              },
              {
                q: "Comment fonctionne la vérification du compte producteur ?",
                a: "Après votre inscription en tant que producteur, votre compte est soumis à validation par notre équipe. Ce processus garantit la qualité et la fiabilité des offres sur la plateforme. La validation prend généralement 24 à 48 heures.",
              },
              {
                q: "Quels modes de paiement sont acceptés ?",
                a: "Nous acceptons le Mobile Money (MTN, Airtel), les virements bancaires, les espèces via nos agents partenaires et les chèques pour les entreprises enregistrées.",
              },
              {
                q: "Comment sont gérées les livraisons ?",
                a: "Les livraisons sont organisées via notre réseau de transporteurs partenaires. Vous pouvez suivre l'état de votre livraison en temps réel depuis votre tableau de bord.",
              },
              {
                q: "Puis-je acheter sans compte ?",
                a: "Vous pouvez consulter le catalogue de produits sans compte. Pour passer une commande, il vous faudra créer un compte client, ce qui ne prend que 2 minutes.",
              },
              {
                q: "La plateforme est-elle disponible en dehors de Brazzaville ?",
                a: "Agrilink Congo est disponible sur tout le territoire national. Nous avons des producteurs et des transporteurs dans les principales villes : Brazzaville, Pointe-Noire, Dolisie et dans les zones rurales environnantes.",
              },
            ].map((item) => (
              <details
                key={item.q}
                className="group border border-gray-100 rounded-xl overflow-hidden"
              >
                <summary className="flex items-center justify-between px-6 py-4 cursor-pointer font-semibold text-gray-900 hover:bg-gray-50 transition-colors list-none">
                  {item.q}
                  <span className="ml-4 flex-shrink-0 w-5 h-5 bg-green-50 rounded-full flex items-center justify-center text-green-600 group-open:rotate-45 transition-transform text-lg font-light">
                    +
                  </span>
                </summary>
                <div className="px-6 pb-5 text-gray-600 text-sm leading-relaxed border-t border-gray-50 pt-4">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ───── CONTACT ───── */}
      <section id="contact" className="py-20 lg:py-28 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-start">
            <div>
              <p className="text-green-700 font-semibold text-sm uppercase tracking-widest mb-3">Contact</p>
              <h2 className="text-3xl lg:text-4xl font-extrabold text-gray-900 mb-5">
                Prenez contact avec nous
              </h2>
              <p className="text-gray-600 leading-relaxed mb-8">
                Une question sur la plateforme, un partenariat à discuter ou un problème technique ?
                Notre équipe est disponible pour vous aider.
              </p>

              <div className="space-y-5">
                {[
                  {
                    icon: <MapPin className="w-5 h-5 text-green-600" />,
                    title: "Adresse",
                    value: "Avenue de la Paix, Brazzaville, République du Congo",
                  },
                  {
                    icon: <Phone className="w-5 h-5 text-green-600" />,
                    title: "Téléphone",
                    value: "+242 06 XXX XX XX",
                  },
                  {
                    icon: <Mail className="w-5 h-5 text-green-600" />,
                    title: "Email",
                    value: "contact@agrilink.cg",
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                      {item.icon}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">{item.title}</p>
                      <p className="text-gray-900 font-medium">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Contact form */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
              <h3 className="text-lg font-bold text-gray-900 mb-6">Envoyez-nous un message</h3>
              <form className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Prénom et nom</label>
                    <input
                      type="text"
                      placeholder="Jean Dupont"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                    <input
                      type="email"
                      placeholder="vous@exemple.cg"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Sujet</label>
                  <input
                    type="text"
                    placeholder="Objet de votre message"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Message</label>
                  <textarea
                    rows={5}
                    placeholder="Décrivez votre demande..."
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                  />
                </div>
                <button
                  type="button"
                  className="w-full py-3 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 transition-colors text-sm"
                >
                  Envoyer le message
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* ───── FOOTER ───── */}
      <footer className="bg-gray-900 text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-10">
            {/* Brand */}
            <div className="lg:col-span-2">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
                  <Leaf className="w-4 h-4 text-white" />
                </div>
                <span className="font-bold text-lg">Agrilink Congo</span>
              </div>
              <p className="text-gray-400 text-sm leading-relaxed max-w-sm">
                La première plateforme digitale qui connecte les producteurs agricoles congolais
                aux acheteurs et aux transporteurs sur tout le territoire national.
              </p>
            </div>

            {/* Liens */}
            <div>
              <h4 className="font-bold text-sm uppercase tracking-wide text-gray-300 mb-4">Navigation</h4>
              <ul className="space-y-2.5 text-sm text-gray-400">
                <li><a href="#a-propos" className="hover:text-green-400 transition-colors">À propos</a></li>
                <li><a href="#services" className="hover:text-green-400 transition-colors">Nos services</a></li>
                <li><a href="#secteurs" className="hover:text-green-400 transition-colors">Secteurs</a></li>
                <li><Link href="/products" className="hover:text-green-400 transition-colors">Produits</Link></li>
                <li><a href="#contact" className="hover:text-green-400 transition-colors">Contact</a></li>
              </ul>
            </div>

            {/* Compte */}
            <div>
              <h4 className="font-bold text-sm uppercase tracking-wide text-gray-300 mb-4">Mon compte</h4>
              <ul className="space-y-2.5 text-sm text-gray-400">
                <li><Link href="/auth/login" className="hover:text-green-400 transition-colors">Connexion</Link></li>
                <li><Link href="/auth/register" className="hover:text-green-400 transition-colors">Créer un compte</Link></li>
                <li><Link href="/auth/login?callbackUrl=/dashboard" className="hover:text-green-400 transition-colors">Tableau de bord</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
            <p>© {new Date().getFullYear()} Agrilink Congo. Tous droits réservés.</p>
            <p>Fait avec ❤️ pour l'agriculture congolaise</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
