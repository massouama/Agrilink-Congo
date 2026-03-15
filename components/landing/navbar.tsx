"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Leaf, Menu, X } from "lucide-react";

const NAV_ITEMS = [
  { id: "a-propos", label: "À propos" },
  { id: "services", label: "Services" },
  { id: "secteurs", label: "Secteurs" },
  { id: "produits", label: "Produits" },
  { id: "comment-ca-marche", label: "Fonctionnement" },
  { id: "contact", label: "Contact" },
];

export function LandingNavbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("");

  // Track active section via scroll position (only on home page)
  useEffect(() => {
    if (!isHome) return;

    const handleScroll = () => {
      const scrollY = window.scrollY + 80;
      let current = "";

      for (const { id } of NAV_ITEMS) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (scrollY >= el.offsetTop) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isHome]);

  function handleNavClick(e: React.MouseEvent, id: string) {
    setMobileOpen(false);
    if (isHome) {
      e.preventDefault();
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
    // If not on home, let href="/#id" navigate naturally
  }

  const linkClass = (id: string) =>
    `text-sm font-medium transition-colors relative pb-0.5 ${
      isHome && activeSection === id
        ? "text-green-700 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-green-600 after:rounded-full"
        : "text-gray-600 hover:text-green-700"
    }`;

  const mobileLinkClass = (id: string) =>
    `block py-2 text-sm font-medium transition-colors ${
      isHome && activeSection === id ? "text-green-700 font-semibold" : "text-gray-700"
    }`;

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
              <Leaf className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-gray-900 text-lg">Agrilink Congo</span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map(({ id, label }) => (
              <a
                key={id}
                href={`/#${id}`}
                onClick={(e) => handleNavClick(e, id)}
                className={linkClass(id)}
              >
                {label}
              </a>
            ))}
          </nav>

          {/* CTA buttons */}
          <div className="hidden md:flex items-center gap-3 flex-shrink-0">
            <Link
              href="/auth/login"
              className="text-sm font-medium text-gray-700 hover:text-green-700 transition-colors px-3 py-1.5"
            >
              Connexion
            </Link>
            <Link
              href="/auth/register"
              className="px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 transition-colors"
            >
              S'inscrire
            </Link>
          </div>

          {/* Mobile menu button */}
          <button
            className="md:hidden p-2 rounded-md text-gray-600 hover:bg-gray-100 transition-colors"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-5 space-y-1">
          {NAV_ITEMS.map(({ id, label }) => (
            <a
              key={id}
              href={`/#${id}`}
              onClick={(e) => handleNavClick(e, id)}
              className={mobileLinkClass(id)}
            >
              {label}
            </a>
          ))}
          <div className="flex gap-3 pt-4 border-t border-gray-100 mt-3">
            <Link
              href="/auth/login"
              onClick={() => setMobileOpen(false)}
              className="flex-1 text-center py-2.5 border border-gray-200 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Connexion
            </Link>
            <Link
              href="/auth/register"
              onClick={() => setMobileOpen(false)}
              className="flex-1 text-center py-2.5 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors"
            >
              S'inscrire
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
