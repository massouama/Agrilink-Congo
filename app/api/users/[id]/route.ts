import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/permissions";
import { AccountStatus, UserRole, EntityType } from "@prisma/client";
import { z } from "zod";

const patchSchema = z.object({
  status: z.nativeEnum(AccountStatus).optional(),
  role: z.nativeEnum(UserRole).optional(),
  note: z.string().optional(),
});

// GET /api/users/[id] – admin only: get full user detail
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { id } = await params;
  const session = await auth();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const user = await prisma.user.findUnique({
    where: { id: id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      address: true,
      city: true,
      country: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          buyerOrders: true,
          producerOrders: true,
          payments: true,
          products: true,
          deliveries: true,
        },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 });
  }

  return NextResponse.json({ user });
}

// PATCH /api/users/[id] – admin only: change status or role
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { id } = await params;
  const session = await auth();
  if (!session?.user || !isAdmin(session)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const user = await prisma.user.findUnique({
    where: { id: id },
    select: { id: true, role: true, status: true, name: true },
  });

  if (!user) {
    return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 });
  }

  // Prevent admin from modifying another admin (safety guard)
  if (user.role === UserRole.ADMIN && session.user.id !== user.id) {
    return NextResponse.json(
      { error: "Impossible de modifier un autre compte administrateur" },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Données invalides", details: parsed.error.errors },
      { status: 400 }
    );
  }

  const { status, role, note } = parsed.data;
  if (!status && !role) {
    return NextResponse.json({ error: "Aucun champ à modifier" }, { status: 400 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.user.update({
      where: { id: id },
      data: {
        ...(status && { status }),
        ...(role && { role }),
      },
      select: { id: true, name: true, email: true, role: true, status: true },
    });

    if (status && status !== user.status) {
      await tx.statusHistory.create({
        data: {
          entityType: EntityType.USER,
          entityId: id,
          oldStatus: user.status,
          newStatus: status,
          changedByUserId: session.user.id,
          note: note ?? `Statut modifié par l'administrateur`,
        },
      });
    }

    return u;
  });

  return NextResponse.json({ user: updated });
}
