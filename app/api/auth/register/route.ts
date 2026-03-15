import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { UserRole, AccountStatus, ClientType } from "@prisma/client";

const registerSchema = z.object({
  name: z.string().min(2, "Le nom doit comporter au moins 2 caractères"),
  email: z.string().email("Adresse email invalide"),
  phone: z.string().optional(),
  city: z.string().optional(),
  password: z.string().min(6, "Le mot de passe doit comporter au moins 6 caractères"),
  role: z.enum(["BUYER", "PRODUCER", "TRANSPORTER"]),
  clientType: z.enum(["DISTRIBUTOR", "RESTAURANT_HOTEL", "PROCESSOR", "INDIVIDUAL"]).optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    const firstError = parsed.error.errors[0]?.message ?? "Données invalides";
    return NextResponse.json({ error: firstError }, { status: 400 });
  }

  const { name, email, phone, city, password, role, clientType } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "Un compte avec cet email existe déjà." },
      { status: 409 }
    );
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  // Buyers are activated immediately; Producers and Transporters require admin verification
  const status: AccountStatus =
    role === UserRole.BUYER ? AccountStatus.ACTIVE : AccountStatus.PENDING_VERIFICATION;

  const user = await prisma.user.create({
    data: {
      name,
      email,
      phone: phone ?? null,
      city: city ?? null,
      password: hashedPassword,
      role: role as UserRole,
      clientType: role === "BUYER" && clientType ? (clientType as ClientType) : null,
      status,
    },
    select: { id: true, name: true, email: true, role: true, status: true },
  });

  return NextResponse.json({ user }, { status: 201 });
}
