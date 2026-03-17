import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/profile/2fa – return current 2FA status
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const user = await (prisma as any).user.findUnique({
    where: { id: session.user.id },
    select: { twoFactorEnabled: true, twoFactorSecret: true },
  });

  return NextResponse.json({
    enabled: user?.twoFactorEnabled ?? false,
    secretConfigured: !!user?.twoFactorSecret,
  });
}

// POST /api/profile/2fa
// body { action: "setup" }   → generate secret + return otpAuthUrl
// body { action: "confirm", token: "123456" } → verify + enable
// body { action: "disable",  token: "123456" } → verify + disable
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const body = await req.json();
  const { action, token } = body as { action: string; token?: string };

  if (action === "setup") {
    // Generate a new secret and return the otpauth URL for QR scanning
    const { authenticator } = await import("otplib");
    const secret = authenticator.generateSecret();
    const label = encodeURIComponent(`Agrilink (${session.user.email})`);
    const issuer = encodeURIComponent("Agrilink Congo");
    const otpAuthUrl = `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}`;

    // Store the secret (not yet enabled — confirmed on next step)
    await (prisma as any).user.update({
      where: { id: session.user.id },
      data: { twoFactorSecret: secret, twoFactorEnabled: false },
    });

    return NextResponse.json({ secret, otpAuthUrl });
  }

  if (action === "confirm") {
    if (!token) {
      return NextResponse.json({ error: "Code TOTP requis" }, { status: 400 });
    }

    const user = await (prisma as any).user.findUnique({
      where: { id: session.user.id },
      select: { twoFactorSecret: true },
    });

    if (!user?.twoFactorSecret) {
      return NextResponse.json(
        { error: "Aucune configuration 2FA en attente. Commencez par l'étape de configuration." },
        { status: 400 }
      );
    }

    const { authenticator } = await import("otplib");
    const isValid = authenticator.verify({ token, secret: user.twoFactorSecret });

    if (!isValid) {
      return NextResponse.json({ error: "Code invalide ou expiré" }, { status: 400 });
    }

    await (prisma as any).user.update({
      where: { id: session.user.id },
      data: { twoFactorEnabled: true },
    });

    return NextResponse.json({ enabled: true });
  }

  if (action === "disable") {
    if (!token) {
      return NextResponse.json({ error: "Code TOTP requis pour désactiver la 2FA" }, { status: 400 });
    }

    const user = await (prisma as any).user.findUnique({
      where: { id: session.user.id },
      select: { twoFactorSecret: true, twoFactorEnabled: true },
    });

    if (!user?.twoFactorEnabled) {
      return NextResponse.json({ error: "La 2FA n'est pas activée" }, { status: 400 });
    }

    const { authenticator } = await import("otplib");
    const isValid = authenticator.verify({ token, secret: user.twoFactorSecret });

    if (!isValid) {
      return NextResponse.json({ error: "Code invalide ou expiré" }, { status: 400 });
    }

    await (prisma as any).user.update({
      where: { id: session.user.id },
      data: { twoFactorEnabled: false, twoFactorSecret: null },
    });

    return NextResponse.json({ enabled: false });
  }

  return NextResponse.json({ error: "Action inconnue" }, { status: 400 });
}
