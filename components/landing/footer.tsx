import Link from "next/link";

export function LandingFooter() {
  return (
    <footer id="contact" className="bg-green-900 text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <p className="sign text-4xl">Une question ?</p>
          <a
            href="mailto:contact@agrilink.cg"
            className="mt-3 inline-block text-lg text-sun underline underline-offset-4"
          >
            contact@agrilink.cg
          </a>
          <p className="mt-3 text-green-100">Avenue de la Paix, Brazzaville</p>
        </div>
        <ul className="space-y-2 text-green-100">
          <li><Link href="/products" className="hover:text-sun">Tous les prix</Link></li>
          <li><Link href="/#metiers" className="hover:text-sun">Vendre, acheter, livrer</Link></li>
          <li><Link href="/#faq" className="hover:text-sun">Questions fréquentes</Link></li>
        </ul>
        <ul className="space-y-2 text-green-100">
          <li><Link href="/auth/login" className="hover:text-sun">Connexion</Link></li>
          <li><Link href="/auth/register" className="hover:text-sun">Créer un compte</Link></li>
        </ul>
      </div>
      <p className="mx-auto max-w-6xl px-4 pb-8 text-sm text-green-200 sm:px-6">
        © {new Date().getFullYear()} Agrilink Congo
      </p>
    </footer>
  );
}
