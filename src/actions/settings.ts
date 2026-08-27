"use server";

import { db } from "@/db";
import { apiKeys, users, companies } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { nanoid } from "nanoid";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

export async function createApiKeyAction(description: string) {
  const user = await requireUser();
  const raw = `nxh_${nanoid(32)}`;
  const prefix = raw.slice(0, 10);
  const hashedKey = crypto.createHash("sha256").update(raw).digest("hex");

  await db.insert(apiKeys).values({ companyId: user.companyId, description, prefix, hashedKey });
  revalidatePath("/settings/api-keys");
  return raw; // shown once to the user
}

export async function revokeApiKeyAction(id: string) {
  const user = await requireUser();
  await db
    .update(apiKeys)
    .set({ status: "revoked" })
    .where(and(eq(apiKeys.id, id), eq(apiKeys.companyId, user.companyId)));
  revalidatePath("/settings/api-keys");
}

export async function inviteUserAction(input: { name: string; email: string; role: string }) {
  const user = await requireUser();
  const tempPassword = nanoid(10);
  const passwordHash = await bcrypt.hash(tempPassword, 10);
  await db.insert(users).values({
    companyId: user.companyId,
    name: input.name,
    email: input.email.toLowerCase().trim(),
    passwordHash,
    role: input.role,
    avatarColor: ["#5b63d3", "#11a897", "#e8a33d", "#e5497a", "#8b5cf6"][Math.floor(Math.random() * 5)],
  });
  revalidatePath("/settings/users");
  return tempPassword; // shown once
}

export async function updateCompanyProfileAction(input: { name: string; slug: string }) {
  const user = await requireUser();
  await db
    .update(companies)
    .set({ name: input.name, slug: input.slug, updatedAt: new Date() })
    .where(eq(companies.id, user.companyId));
  revalidatePath("/settings/company");
}
