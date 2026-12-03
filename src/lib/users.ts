import crypto from "node:crypto";
import { and, eq, or, sql } from "drizzle-orm";
import { ADMIN_ACCOUNTS, CHANNELS, PLATFORMS, type Platform } from "@/lib/config";
import { getDb, schema } from "@/lib/db";
import type { Identity } from "@/lib/auth/providers";

export class AccountError extends Error {
  constructor(public code: "conta_em_uso" | "plataforma_ja_conectada" | "ultima_conta") {
    super(code);
  }
}

function isAdminIdentity(platform: Platform, identity: Identity) {
  return (
    ADMIN_ACCOUNTS.includes(`${platform}:${identity.username.toLowerCase()}`) ||
    ADMIN_ACCOUNTS.includes(`${platform}:${identity.platformUserId.toLowerCase()}`)
  );
}

/**
 * Perfis da dona dos canais (TWITCH_CHANNEL e KICK_CHANNEL): ela não ganha Kruso Points pela própria live nem entra no
 * ranking. Quem só administra o painel (ADMIN_ACCOUNTS) pontua normalmente.
 */
export async function getStreamerUserIds(): Promise<string[]> {
  const db = await getDb();
  const isChannel = (platform: "twitch" | "kick") =>
    and(eq(schema.accounts.platform, platform), eq(sql`lower(${schema.accounts.username})`, CHANNELS[platform]));
  const rows = await db.selectDistinct({ userId: schema.accounts.userId }).from(schema.accounts).where(or(isChannel("twitch"), isChannel("kick")));
  return rows.map((r) => r.userId);
}

/** Login: devolve o usuário dono da conta, criando um novo na primeira vez. */
export async function findOrCreateUser(platform: Platform, identity: Identity): Promise<string> {
  const db = await getDb();
  const [existing] = await db
    .select()
    .from(schema.accounts)
    .where(and(eq(schema.accounts.platform, platform), eq(schema.accounts.platformUserId, identity.platformUserId)));

  if (existing) {
    await db
      .update(schema.accounts)
      .set({ username: identity.username, displayName: identity.displayName, avatarUrl: identity.avatarUrl })
      .where(eq(schema.accounts.id, existing.id));
    if (isAdminIdentity(platform, identity)) {
      await db.update(schema.users).set({ role: "admin" }).where(eq(schema.users.id, existing.userId));
    }
    return existing.userId;
  }

  const userId = crypto.randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(schema.users).values({
      id: userId,
      displayName: identity.displayName,
      avatarUrl: identity.avatarUrl,
      role: isAdminIdentity(platform, identity) ? "admin" : "viewer",
    });
    await tx.insert(schema.accounts).values({ id: crypto.randomUUID(), userId, platform, ...identity });
  });
  return userId;
}

/** Conecta mais uma plataforma à conta de quem já está logado. */
export async function linkAccount(userId: string, platform: Platform, identity: Identity) {
  const db = await getDb();
  const [owner] = await db
    .select()
    .from(schema.accounts)
    .where(and(eq(schema.accounts.platform, platform), eq(schema.accounts.platformUserId, identity.platformUserId)));

  if (owner && owner.userId !== userId) throw new AccountError("conta_em_uso");
  if (owner) {
    await db
      .update(schema.accounts)
      .set({ username: identity.username, displayName: identity.displayName, avatarUrl: identity.avatarUrl })
      .where(eq(schema.accounts.id, owner.id));
  } else {
    const [samePlatform] = await db
      .select({ id: schema.accounts.id })
      .from(schema.accounts)
      .where(and(eq(schema.accounts.userId, userId), eq(schema.accounts.platform, platform)));
    if (samePlatform) throw new AccountError("plataforma_ja_conectada");
    await db.insert(schema.accounts).values({ id: crypto.randomUUID(), userId, platform, ...identity });
  }

  if (isAdminIdentity(platform, identity)) {
    await db.update(schema.users).set({ role: "admin" }).where(eq(schema.users.id, userId));
  }
}

/** Desconecta uma plataforma. A conta precisa continuar com pelo menos uma, para dar para entrar. */
export async function unlinkAccount(userId: string, platform: Platform) {
  const db = await getDb();
  const linked = await db.select({ platform: schema.accounts.platform }).from(schema.accounts).where(eq(schema.accounts.userId, userId));
  if (!linked.some((a) => a.platform === platform)) return;
  // Só as plataformas em uso servem para entrar.
  if (linked.filter((a) => PLATFORMS.includes(a.platform)).length <= 1) throw new AccountError("ultima_conta");
  await db.delete(schema.accounts).where(and(eq(schema.accounts.userId, userId), eq(schema.accounts.platform, platform)));
  await db.delete(schema.presence).where(and(eq(schema.presence.userId, userId), eq(schema.presence.platform, platform)));
}

/** Exclui a conta e tudo ligado a ela (LGPD). */
export async function deleteUser(userId: string) {
  const db = await getDb();
  await db.delete(schema.users).where(eq(schema.users.id, userId));
}
