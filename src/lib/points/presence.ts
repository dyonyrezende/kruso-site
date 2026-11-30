import { and, eq, inArray, sql } from "drizzle-orm";
import type { Platform } from "@/lib/config";
import { getDb, schema } from "@/lib/db";

const CHUNK = 500;

/** Converte IDs de uma plataforma nos IDs de usuários do site (só quem conectou a conta). */
export async function usersForPlatformIds(platform: Platform, platformUserIds: string[]): Promise<string[]> {
  const unique = [...new Set(platformUserIds.map(String))];
  if (!unique.length) return [];
  const db = await getDb();
  const out: string[] = [];
  for (let i = 0; i < unique.length; i += CHUNK) {
    const rows = await db
      .select({ userId: schema.accounts.userId })
      .from(schema.accounts)
      .where(and(eq(schema.accounts.platform, platform), inArray(schema.accounts.platformUserId, unique.slice(i, i + CHUNK))));
    out.push(...rows.map((r) => r.userId));
  }
  return out;
}

async function touch(rows: { userId: string; platform: Platform; source: "chat" | "extension" }[], at: Date) {
  if (!rows.length) return;
  const db = await getDb();
  for (let i = 0; i < rows.length; i += CHUNK) {
    await db
      .insert(schema.presence)
      .values(rows.slice(i, i + CHUNK).map((r) => ({ ...r, lastSeenAt: at })))
      .onConflictDoUpdate({
        target: [schema.presence.userId, schema.presence.platform, schema.presence.source],
        set: { lastSeenAt: sql`greatest(${schema.presence.lastSeenAt}, excluded.last_seen_at)` },
      });
  }
}

/** Mensagem no chat (Kick/YouTube): conta como presença por alguns minutos (configurável no painel). */
export async function recordChatPresence(platform: Platform, platformUserIds: string[], at = new Date()) {
  const userIds = await usersForPlatformIds(platform, platformUserIds);
  await touch(
    [...new Set(userIds)].map((userId) => ({ userId, platform, source: "chat" as const })),
    at,
  );
}

/** Sinal da extensão: a pessoa está com a live aberta nessas plataformas. */
export async function recordExtensionPresence(userId: string, platforms: Platform[], at = new Date()) {
  await touch(
    [...new Set(platforms)].map((platform) => ({ userId, platform, source: "extension" as const })),
    at,
  );
}
