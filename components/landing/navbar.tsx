"use client";

import { useState } from "react";
import Link from "next/link";
import { Leaf, Menu, X } from "lucide-react";

export function LandingNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
              <Leaf className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-gray-900 text-lg">Agrilink Congo</span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-7">
            <a href="#a-propos" className="text-sm text-gray-600 hover:text-green-700 transition-colors font-medium">
              À propos
            </a>
            <a href="#services" className="text-sm text-gray-600 hover:text-green-700 transition-colors font-medium">
              Services
            </a>
            <a href="#secteurs" className="text-sm text-gray-600 hover:text-green-700 transition-colors font-medium">
              Secteurs
            </a>
            <Link href="/products" className="text-sm text-gray-600 hover:text-green-700 transition-colors font-medium">
              Produits
            </Link>
            <a href="#comment-ca-marche" className="text-sm text-gray-600 hover:text-green-700 transition-colors font-medium">
              Fonctionnement
            </a>
            <a href="#contact" className="text-sm text-gray-600 hover:text-green-700 transition-colors font-medium">
              Contact
            </a>
          </nav>

          {/* CTA buttons */}
          <div className="hidden md:flex items-center gap-3">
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
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-5 space-y-3">
          <a href="#a-propos" onClick={() => setMobileOpen(false)} className="block py-2 text-sm text-gray-700 font-medium">À propos</a>
          <a href="#services" onClick={() => setMobileOpen(false)} className="block py-2 text-sm text-gray-700 font-medium">Services</a>
          <a href="#secteurs" onClick={() => setMobileOpen(false)} className="block py-2 text-sm text-gray-700 font-medium">Secteurs</a>
          <Link href="/products" onClick={() => setMobileOpen(false)} className="block py-2 text-sm text-gray-700 font-medium">Produits</Link>
          <a href="#comment-ca-marche" onClick={() => setMobileOpen(false)} className="block py-2 text-sm text-gray-700 font-medium">Fonctionnement</a>
          <a href="#contact" onClick={() => setMobileOpen(false)} className="block py-2 text-sm text-gray-700 font-medium">Contact</a>
          <div className="flex gap-3 pt-3 border-t border-gray-100">
            <Link
              href="/auth/login"
              className="flex-1 text-center py-2.5 border border-gray-200 rounded-lg text-sm font-semibold text-gray-700"
            >
              Connexion
            </Link>
            <Link
              href="/auth/register"
              className="flex-1 text-center py-2.5 bg-green-600 text-white rounded-lg text-sm font-semibold"
            >
              S'inscrire
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
