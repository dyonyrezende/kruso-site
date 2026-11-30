import { eq } from "drizzle-orm";
import type { Platform } from "@/lib/config";
import { decrypt, encrypt } from "@/lib/crypto";
import { getDb, schema } from "@/lib/db";
import { refreshToken, type Identity, type TokenSet } from "@/lib/auth/providers";

export type BroadcasterToken = { accessToken: string; platformUserId: string; username: string };

export async function saveBroadcasterConnection(platform: Platform, identity: Identity, tokens: TokenSet) {
  const db = await getDb();
  const values = {
    platformUserId: identity.platformUserId,
    username: identity.username,
    accessToken: encrypt(tokens.accessToken),
    refreshToken: tokens.refreshToken ? encrypt(tokens.refreshToken) : null,
    expiresAt: tokens.expiresAt,
    scopes: tokens.scopes,
    lastError: null,
    updatedAt: new Date(),
  };
  await db
    .insert(schema.broadcasterConnections)
    .values({ platform, ...values })
    .onConflictDoUpdate({ target: schema.broadcasterConnections.platform, set: values });
}

export async function removeBroadcasterConnection(platform: Platform) {
  const db = await getDb();
  await db.delete(schema.broadcasterConnections).where(eq(schema.broadcasterConnections.platform, platform));
}

export async function setBroadcasterError(platform: Platform, error: string | null) {
  const db = await getDb();
  await db
    .update(schema.broadcasterConnections)
    .set({ lastError: error })
    .where(eq(schema.broadcasterConnections.platform, platform));
}

/** Token válido da conta da streamer (renova sozinho quando está para expirar). */
export async function getBroadcasterToken(platform: Platform): Promise<BroadcasterToken | null> {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(schema.broadcasterConnections)
    .where(eq(schema.broadcasterConnections.platform, platform));
  if (!row) return null;

  const base = { platformUserId: row.platformUserId, username: row.username };
  const expiring = row.expiresAt && row.expiresAt.getTime() - Date.now() < 2 * 60 * 1000;
  if (!expiring) return { ...base, accessToken: decrypt(row.accessToken) };
  if (!row.refreshToken) {
    await setBroadcasterError(platform, "O acesso expirou. Conecte o canal de novo.");
    return null;
  }

  try {
    const tokens = await refreshToken(platform, decrypt(row.refreshToken));
    await db
      .update(schema.broadcasterConnections)
      .set({
        accessToken: encrypt(tokens.accessToken),
        refreshToken: tokens.refreshToken ? encrypt(tokens.refreshToken) : row.refreshToken,
        expiresAt: tokens.expiresAt,
        lastError: null,
        updatedAt: new Date(),
      })
      .where(eq(schema.broadcasterConnections.platform, platform));
    return { ...base, accessToken: tokens.accessToken };
  } catch (err) {
    await setBroadcasterError(platform, `Não foi possível renovar o acesso: ${(err as Error).message}`);
    return null;
  }
}
