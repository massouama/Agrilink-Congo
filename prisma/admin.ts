/** Creates an administrator, or gives an existing account admin rights and a new password. */
import { createInterface } from "node:readline/promises";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const MIN_LENGTH = 12;

async function main() {
  const lines: string[] = [];
  for await (const line of createInterface({ input: process.stdin })) lines.push(line);
  const [email = "", password = ""] = lines;
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Adresse email invalide.");
  if (password.length < MIN_LENGTH) throw new Error(`Mot de passe trop court (${MIN_LENGTH} caractères minimum).`);

  const access = { password: await bcrypt.hash(password, 12), role: "ADMIN", status: "ACTIVE" } as const;
  await prisma.user.upsert({
    where: { email },
    update: access,
    create: { email, name: "Administrateur", ...access },
  });
  console.log(`Compte administrateur prêt : ${email}`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
