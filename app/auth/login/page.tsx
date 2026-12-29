"use client";

import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertTriangle, CheckCircle, } from "lucide-react";
import Link from "next/link";
import { Wordmark } from "@/components/ui/wordmark";

const LOGIN_ERRORS: Record<string, string> = {
  invalid: "Email ou mot de passe incorrect.",
  suspended: "Compte suspendu. Contactez l'administrateur.",
  disabled: "Compte désactivé.",
  rejected: "Compte rejeté.",
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard";
  const registered = searchParams.get("registered") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError(LOGIN_ERRORS[result.code ?? ""] ?? "Connexion impossible pour le moment. Réessayez.");
      setLoading(false);
    } else {
      router.push(callbackUrl);
    }
  }

  return (
    <div className="flag-ground min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-5 inline-block">
          <Wordmark />
        </Link>

        {/* Success message after registration */}
        {registered && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 border border-green-100 text-green-700 text-sm mb-5">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            Compte créé avec succès ! Connectez-vous pour accéder à votre espace.
          </div>
        )}

        {/* Form */}
        <div className="sheet p-8">
          <h1 className="mb-6 text-4xl text-ink">Connexion</h1>

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm mb-4">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Adresse email
              </label>
              <Input
                type="email"
                placeholder="vous@exemple.cg"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Mot de passe
              </label>
              <Input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            <Button type="submit" className="w-full" isLoading={loading}>
              Se connecter
            </Button>
          </form>

          <p className="mt-5 text-sm text-gray-600">
            Pas encore de compte ?{" "}
            <Link href="/auth/register" className="font-semibold text-green-700 underline underline-offset-2">
              Créer un compte
            </Link>
          </p>

          {/* Dev hint */}
          {process.env.NODE_ENV === "development" && (
            <div className="mt-6 p-3 bg-gray-50 rounded-lg text-xs text-gray-500">
              <p className="font-medium mb-1">Comptes de test :</p>
              <p>Admin: admin@agrilink.cg / admin123</p>
              <p>Producteur: producteur@agrilink.cg / user123</p>
              <p>Client: acheteur@agrilink.cg / user123</p>
            </div>
          )}
        </div>

              </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
