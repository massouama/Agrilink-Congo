"use client";

import { useState, useEffect } from "react";
import {
  Shield,
  ShieldCheck,
  ShieldOff,
  Loader2,
  AlertTriangle,
  CheckCircle,
  Copy,
  ExternalLink,
} from "lucide-react";

interface TwoFactorState {
  enabled: boolean;
  secretConfigured: boolean;
}

interface SetupData {
  secret: string;
  otpAuthUrl: string;
}

export function TwoFactorForm() {
  const [state, setState] = useState<TwoFactorState | null>(null);
  const [setup, setSetup] = useState<SetupData | null>(null);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetchingStatus, setFetchingStatus] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [step, setStep] = useState<"idle" | "setup" | "confirm" | "disable">("idle");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/profile/2fa")
      .then((r) => r.json())
      .then((d) => setState(d))
      .finally(() => setFetchingStatus(false));
  }, []);

  function flash(msg: string) {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 5000);
  }

  async function handleSetup() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/profile/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setup" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      setSetup(data);
      setStep("confirm");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm() {
    if (!token || token.length !== 6) {
      setError("Entrez le code à 6 chiffres de votre application.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/profile/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm", token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      setState({ enabled: true, secretConfigured: true });
      setSetup(null);
      setStep("idle");
      setToken("");
      flash("Authentification à deux facteurs activée !");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }

  async function handleDisable() {
    if (!token || token.length !== 6) {
      setError("Entrez le code à 6 chiffres de votre application.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/profile/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disable", token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      setState({ enabled: false, secretConfigured: false });
      setStep("idle");
      setToken("");
      flash("Authentification à deux facteurs désactivée.");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }

  function copySecret() {
    if (setup?.secret) {
      navigator.clipboard.writeText(setup.secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  const qrCodeImgUrl = setup?.otpAuthUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(setup.otpAuthUrl)}`
    : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        {state?.enabled ? (
          <ShieldCheck className="w-5 h-5 text-green-600" />
        ) : (
          <ShieldOff className="w-5 h-5 text-gray-400" />
        )}
        <div>
          <p className="text-sm font-semibold text-gray-900">
            Authentification à deux facteurs (2FA)
          </p>
          <p className="text-xs text-gray-500">
            {state?.enabled
              ? "Activée — votre compte est protégé par une 2FA."
              : "Désactivée — ajoutez une couche de sécurité supplémentaire."}
          </p>
        </div>
        {state?.enabled && (
          <span className="ml-auto text-xs bg-green-100 text-green-700 font-semibold px-2 py-0.5 rounded-full">
            Activée
          </span>
        )}
      </div>

      {fetchingStatus && (
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Loader2 className="w-4 h-4 animate-spin" /> Chargement...
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
          <CheckCircle className="w-4 h-4" /> {success}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-lg text-red-700 text-sm">
          <AlertTriangle className="w-4 h-4" /> {error}
        </div>
      )}

      {/* Idle: not configured */}
      {!fetchingStatus && state && !state.enabled && step === "idle" && (
        <button
          onClick={handleSetup}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
          Activer la 2FA
        </button>
      )}

      {/* Setup + confirm step */}
      {step === "confirm" && setup && (
        <div className="p-5 bg-gray-50 rounded-xl border border-gray-200 space-y-4">
          <div>
            <p className="text-sm font-semibold text-gray-800 mb-1">
              1. Scannez le QR code avec Google Authenticator ou Authy
            </p>
            {qrCodeImgUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrCodeImgUrl}
                alt="QR Code 2FA"
                width={160}
                height={160}
                className="rounded-lg border border-gray-200 bg-white p-2"
              />
            )}
            <p className="text-xs text-gray-500 mt-2">
              Ou entrez manuellement la clé secrète dans votre application :
            </p>
            <div className="flex items-center gap-2 mt-1">
              <code className="text-xs bg-white border border-gray-200 px-3 py-1.5 rounded-lg font-mono text-gray-700 tracking-widest select-all">
                {setup.secret}
              </code>
              <button
                onClick={copySecret}
                className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-100 transition-colors"
                title="Copier"
              >
                {copied ? <CheckCircle className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
              </button>
              <a
                href={setup.otpAuthUrl}
                className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-100 transition-colors"
                title="Ouvrir dans l'application"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-gray-800 mb-2">
              2. Entrez le code à 6 chiffres généré par votre application
            </p>
            <div className="flex items-center gap-3">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={token}
                onChange={(e) => {
                  setToken(e.target.value.replace(/\D/g, "").slice(0, 6));
                  setError(null);
                }}
                placeholder="000000"
                className="w-32 px-3 py-2 border border-gray-200 rounded-lg text-sm font-mono text-center tracking-widest focus:outline-none focus:ring-2 focus:ring-green-500"
              />
              <button
                onClick={handleConfirm}
                disabled={loading || token.length !== 6}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                Confirmer
              </button>
              <button
                onClick={() => { setStep("idle"); setSetup(null); setToken(""); setError(null); }}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Disable step */}
      {!fetchingStatus && state?.enabled && step === "idle" && (
        <button
          onClick={() => { setStep("disable"); setToken(""); setError(null); }}
          className="flex items-center gap-2 px-4 py-2 border border-red-200 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors"
        >
          <ShieldOff className="w-4 h-4" /> Désactiver la 2FA
        </button>
      )}

      {step === "disable" && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl space-y-3">
          <p className="text-sm font-medium text-red-800">
            Entrez votre code TOTP actuel pour désactiver la 2FA
          </p>
          <div className="flex items-center gap-3">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={token}
              onChange={(e) => {
                setToken(e.target.value.replace(/\D/g, "").slice(0, 6));
                setError(null);
              }}
              placeholder="000000"
              className="w-32 px-3 py-2 border border-red-200 rounded-lg text-sm font-mono text-center tracking-widest focus:outline-none focus:ring-2 focus:ring-red-400 bg-white"
            />
            <button
              onClick={handleDisable}
              disabled={loading || token.length !== 6}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Désactiver
            </button>
            <button
              onClick={() => { setStep("idle"); setToken(""); setError(null); }}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Annuler
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
