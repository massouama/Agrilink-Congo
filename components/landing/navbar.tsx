"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Wordmark } from "@/components/ui/wordmark";

const LINKS = [
  { href: "/products", label: "Tous les prix" },
  { href: "/#metiers", label: "Vendre, acheter, livrer" },
  { href: "/#faq", label: "Questions" },
  { href: "/#contact", label: "Contact" },
];

export function LandingNavbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b-2 border-ink bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-4 sm:px-6">
        <Link href="/">
          <Wordmark />
        </Link>
        <nav className="hidden flex-1 gap-6 lg:flex">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="text-ink hover:underline hover:underline-offset-4">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-5 sm:flex">
          <Link href="/auth/login" className="font-medium text-ink hover:underline hover:underline-offset-4">
            Connexion
          </Link>
          <Link href="/auth/register" className="btn-main px-4 py-2 font-semibold">
            Créer un compte
          </Link>
        </div>
        <button
          type="button"
          className="ml-auto p-2 text-ink sm:ml-0 lg:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Menu"
          aria-expanded={open}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
      {open && (
        <nav className="border-t border-gray-200 px-4 py-3 lg:hidden">
          {[...LINKS, { href: "/auth/login", label: "Connexion" }, { href: "/auth/register", label: "Créer un compte" }].map(
            (link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="block py-2.5 text-lg font-medium text-ink"
              >
                {link.label}
              </Link>
            )
          )}
        </nav>
      )}
    </header>
  );
}
