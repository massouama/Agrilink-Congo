"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Leaf, ShoppingCart, AlertTriangle, CheckCircle, ArrowLeft, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Role = "BUYER" | "PRODUCER" | "TRANSPORTER";

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [role, setRole] = useState<Role | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    city: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!role) return;
    if (form.password !== form.confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    if (form.password.length < 6) {
      setError("Le mot de passe doit comporter au moins 6 caractères.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, role }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Une erreur est survenue.");
        return;
      }

      setSuccess(true);
      setTimeout(() => router.push("/auth/login?registered=1"), 2500);
    } catch {
      setError("Impossible de contacter le serveur. Réessayez.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 text-center max-w-md w-full">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-extrabold text-gray-900 mb-3">Compte créé !</h2>
          {role === "BUYER" ? (
            <p className="text-gray-500 text-sm leading-relaxed">
              Votre compte acheteur a été créé avec succès. Vous pouvez maintenant vous connecter.
            </p>
          ) : (
            <p className="text-gray-500 text-sm leading-relaxed">
              Votre compte {role === "PRODUCER" ? "producteur" : "transporteur"} a été créé avec succès.
              Il est en cours de vérification par notre équipe. Vous recevrez une confirmation sous 24-48h.
            </p>
          )}
          <p className="text-xs text-gray-400 mt-4">Redirection vers la page de connexion...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Brand */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 justify-center">
            <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-extrabold text-gray-900">Agrilink Congo</span>
          </Link>
          <p className="text-gray-500 text-sm mt-2">Créez votre compte gratuitement</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {/* Steps indicator */}
          <div className="flex border-b border-gray-100">
            <div className={`flex-1 py-3 text-center text-xs font-semibold transition-colors ${step === 1 ? "bg-green-50 text-green-700" : "text-gray-400"}`}>
              1. Choisir mon profil
            </div>
            <div className={`flex-1 py-3 text-center text-xs font-semibold transition-colors ${step === 2 ? "bg-green-50 text-green-700" : "text-gray-400"}`}>
              2. Mes informations
            </div>
          </div>

          <div className="p-8">
            {/* ─── Step 1: Role selection ─── */}
            {step === 1 && (
              <div>
                <h2 className="text-lg font-extrabold text-gray-900 mb-2">Qui êtes-vous ?</h2>
                <p className="text-sm text-gray-500 mb-7">
                  Choisissez votre profil pour accéder aux fonctionnalités adaptées à vos besoins.
                </p>

                <div className="grid sm:grid-cols-3 gap-4 mb-8">
                  {/* Acheteur */}
                  <button
                    type="button"
                    onClick={() => setRole("BUYER")}
                    className={`relative rounded-xl border-2 p-5 text-left transition-all ${
                      role === "BUYER"
                        ? "border-green-500 bg-green-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    {role === "BUYER" && (
                      <div className="absolute top-3 right-3 w-5 h-5 bg-green-600 rounded-full flex items-center justify-center">
                        <CheckCircle className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                    <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center mb-3">
                      <ShoppingCart className="w-5 h-5 text-blue-600" />
                    </div>
                    <h3 className="font-bold text-gray-900 mb-1">Acheteur</h3>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      J&apos;achète des produits agricoles frais auprès des producteurs.
                    </p>
                    <ul className="mt-3 space-y-1 text-xs text-gray-500">
                      <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-green-500" /> Accès immédiat</li>
                      <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-green-500" /> Commandes en ligne</li>
                      <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-green-500" /> Suivi de livraison</li>
                    </ul>
                  </button>

                  {/* Producteur */}
                  <button
                    type="button"
                    onClick={() => setRole("PRODUCER")}
                    className={`relative rounded-xl border-2 p-5 text-left transition-all ${
                      role === "PRODUCER"
                        ? "border-green-500 bg-green-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    {role === "PRODUCER" && (
                      <div className="absolute top-3 right-3 w-5 h-5 bg-green-600 rounded-full flex items-center justify-center">
                        <CheckCircle className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                    <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center mb-3">
                      <Leaf className="w-5 h-5 text-green-600" />
                    </div>
                    <h3 className="font-bold text-gray-900 mb-1">Producteur</h3>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      Je suis agriculteur et je vends mes produits sur la plateforme.
                    </p>
                    <ul className="mt-3 space-y-1 text-xs text-gray-500">
                      <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-green-500" /> Publiez vos produits</li>
                      <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-green-500" /> Gérez vos commandes</li>
                      <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-orange-400" /> Vérification 48h</li>
                    </ul>
                  </button>

                  {/* Transporteur */}
                  <button
                    type="button"
                    onClick={() => setRole("TRANSPORTER")}
                    className={`relative rounded-xl border-2 p-5 text-left transition-all ${
                      role === "TRANSPORTER"
                        ? "border-green-500 bg-green-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    {role === "TRANSPORTER" && (
                      <div className="absolute top-3 right-3 w-5 h-5 bg-green-600 rounded-full flex items-center justify-center">
                        <CheckCircle className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                    <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center mb-3">
                      <Truck className="w-5 h-5 text-orange-600" />
                    </div>
                    <h3 className="font-bold text-gray-900 mb-1">Transporteur</h3>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      Je transporte des marchandises et assure les livraisons.
                    </p>
                    <ul className="mt-3 space-y-1 text-xs text-gray-500">
                      <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-green-500" /> Missions disponibles</li>
                      <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-green-500" /> Suivi en temps réel</li>
                      <li className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-orange-400" /> Vérification 48h</li>
                    </ul>
                  </button>
                </div>

                {(role === "PRODUCER" || role === "TRANSPORTER") && (
                  <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-100 rounded-lg text-xs text-amber-700 mb-6">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>
                      Les comptes {role === "PRODUCER" ? "producteurs" : "transporteurs"} sont vérifiés par notre équipe avant activation (24-48h).
                    </span>
                  </div>
                )}

                <Button
                  type="button"
                  className="w-full"
                  disabled={!role}
                  onClick={() => setStep(2)}
                >
                  Continuer →
                </Button>
              </div>
            )}

            {/* ─── Step 2: Form ─── */}
            {step === 2 && (
              <div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-5 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" /> Retour
                </button>

                <h2 className="text-lg font-extrabold text-gray-900 mb-1">Vos informations</h2>
                <p className="text-sm text-gray-500 mb-6">
                  Inscription en tant que{" "}
                  <span className="font-semibold text-green-700">
                    {role === "BUYER" ? "Acheteur" : role === "PRODUCER" ? "Producteur" : "Transporteur"}
                  </span>
                </p>

                {error && (
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm mb-5">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Nom complet *</label>
                      <Input
                        name="name"
                        placeholder="Jean Moukala"
                        value={form.name}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Téléphone</label>
                      <Input
                        name="phone"
                        type="tel"
                        placeholder="+242 06 XXX XX XX"
                        value={form.phone}
                        onChange={handleChange}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Adresse email *</label>
                    <Input
                      name="email"
                      type="email"
                      placeholder="vous@exemple.cg"
                      value={form.email}
                      onChange={handleChange}
                      required
                      autoComplete="email"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Ville</label>
                    <Input
                      name="city"
                      placeholder="Brazzaville"
                      value={form.city}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Mot de passe *</label>
                      <Input
                        name="password"
                        type="password"
                        placeholder="••••••••"
                        value={form.password}
                        onChange={handleChange}
                        required
                        autoComplete="new-password"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirmer *</label>
                      <Input
                        name="confirmPassword"
                        type="password"
                        placeholder="••••••••"
                        value={form.confirmPassword}
                        onChange={handleChange}
                        required
                        autoComplete="new-password"
                      />
                    </div>
                  </div>

                  <Button type="submit" className="w-full mt-2" isLoading={loading}>
                    Créer mon compte
                  </Button>
                </form>
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-sm text-gray-500 mt-5">
          Déjà un compte ?{" "}
          <Link href="/auth/login" className="text-green-700 font-semibold hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
}
