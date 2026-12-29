import Link from "next/link";
import { LandingFooter } from "@/components/landing/footer";
import { LandingNavbar } from "@/components/landing/navbar";
import { PriceBoard } from "@/components/products/price-board";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

const TRADES = [
  {
    verb: "Vendre",
    who: "Producteurs",
    text: "Publiez votre récolte avec votre prix et votre stock. Les commandes arrivent sur votre compte et la facture se crée à partir de la commande.",
    link: "Ouvrir un compte producteur",
  },
  {
    verb: "Acheter",
    who: "Restaurants, grossistes, transformateurs, particuliers",
    text: "Comparez les prix et les origines, commandez à plusieurs producteurs, payez par Mobile Money et gardez toutes vos factures.",
    link: "Ouvrir un compte client",
  },
  {
    verb: "Livrer",
    who: "Transporteurs",
    text: "Recevez des missions avec l'adresse de collecte et de livraison, et suivez ce qui vous est dû pour chaque course.",
    link: "Ouvrir un compte transporteur",
  },
];

const STEPS = [
  { who: "Le client", text: "choisit ses produits et passe commande." },
  { who: "Le producteur", text: "confirme, prépare la marchandise et émet la facture." },
  { who: "Le client", text: "paie par Mobile Money ou par virement." },
  { who: "Le transporteur", text: "collecte au champ et livre à l'adresse indiquée." },
];

const CROPS = [
  "Manioc", "Plantain", "Maïs", "Igname", "Arachide", "Tomate", "Piment", "Oignon", "Mangue",
  "Avocat", "Ananas", "Poisson", "Poulet", "Café", "Cacao", "Huile de palme",
];

const FAQ = [
  {
    q: "L'inscription est-elle gratuite ?",
    a: "Oui, pour les clients, les producteurs et les transporteurs. Une commission de 5 % s'ajoute au montant de chaque commande.",
  },
  {
    q: "Pourquoi mon compte producteur est-il en attente ?",
    a: "Notre équipe vérifie chaque producteur et chaque transporteur avant de l'activer. Comptez 24 à 48 heures. Les comptes clients sont actifs tout de suite.",
  },
  {
    q: "Comment payer ?",
    a: "Par Mobile Money, par virement, en espèces ou par chèque. Le choix se fait au moment de régler la facture.",
  },
  {
    q: "Puis-je voir les prix sans compte ?",
    a: "Oui, tous les prix sont publics. Le compte n'est nécessaire que pour commander.",
  },
];

export default async function LandingPage() {
  const products = await prisma.product.findMany({
    where: { status: "PUBLISHED", stock: { gt: 0 } },
    include: { producer: { select: { name: true, city: true } } },
    take: 6,
    orderBy: { createdAt: "desc" },
  });

  return (
    <>
      <LandingNavbar />

      <section className="flag-ground">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:py-20">
          <div>
            <h1 className="text-6xl leading-[0.92] text-ink sm:text-7xl xl:text-8xl">
              Les prix du marché, fixés par ceux qui cultivent
            </h1>
            <p className="mt-6 max-w-md text-lg text-ink">
              Agrilink relie les producteurs du Congo à leurs clients et aux transporteurs. Commande,
              facture, paiement et livraison se suivent au même endroit.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link href="/products" className="btn-main px-6 py-3.5 font-semibold">
                Voir tous les prix
              </Link>
              <Link
                href="/auth/register"
                className="font-semibold text-ink underline decoration-2 underline-offset-4 hover:decoration-4"
              >
                Vendre ma récolte
              </Link>
            </div>
          </div>

          <div id="prix" className="border-2 border-ink bg-white p-4 sm:p-6">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 className="text-3xl text-ink">Mercuriale</h2>
              <p className="text-sm text-gray-600">{formatDate(new Date())}</p>
            </div>
            {products.length > 0 ? (
              <PriceBoard products={products} />
            ) : (
              <p className="border-y-2 border-ink py-8 text-gray-600">
                Aucun produit en vente aujourd'hui. Les prochains prix publiés par les producteurs
                s'afficheront ici.
              </p>
            )}
          </div>
        </div>
      </section>

      <section id="metiers" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-20 sm:px-6 lg:py-28">
        <div className="divide-y-2 divide-ink border-y-2 border-ink">
          {TRADES.map((trade) => (
            <div key={trade.verb} className="grid gap-4 py-8 lg:grid-cols-[1fr_1.4fr_15rem] lg:items-center lg:gap-12">
              <h2 className="text-6xl leading-none text-green-700 lg:text-7xl">{trade.verb}</h2>
              <div>
                <p className="font-semibold text-ink">{trade.who}</p>
                <p className="mt-1 max-w-prose text-gray-600">{trade.text}</p>
              </div>
              <Link
                href="/auth/register"
                className="justify-self-start font-semibold text-ink underline decoration-sun decoration-4 underline-offset-4 hover:bg-sun"
              >
                {trade.link}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section id="commande" className="scroll-mt-16 bg-green-700 text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="max-w-2xl text-5xl leading-none sm:text-6xl">
            Une commande, du champ à la porte
          </h2>
          <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <li key={step.text} className="border-t-2 border-sun pt-4">
                <span className="sign text-5xl leading-none text-sun">{i + 1}</span>
                <p className="mt-3 text-lg leading-snug">
                  <strong>{step.who}</strong> {step.text}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <h2 className="text-2xl text-gray-600">Chercher un prix</h2>
        <p className="sign mt-4 flex flex-wrap gap-x-6 gap-y-1 text-4xl text-ink sm:text-6xl">
          {CROPS.map((crop) => (
            <Link
              key={crop}
              href={`/products?search=${encodeURIComponent(crop)}`}
              className="hover:bg-sun"
            >
              {crop}
            </Link>
          ))}
        </p>
      </section>

      <section id="faq" className="scroll-mt-16 border-t border-gray-200 bg-gray-50">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-5xl leading-none text-ink">Avant de commencer</h2>
          <dl className="space-y-8">
            {FAQ.map((item) => (
              <div key={item.q}>
                <dt className="text-lg font-semibold text-ink">{item.q}</dt>
                <dd className="mt-1 max-w-prose text-gray-600">{item.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <LandingFooter />
    </>
  );
}
