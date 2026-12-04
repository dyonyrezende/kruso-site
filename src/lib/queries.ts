// Leituras usadas pelas páginas. Todas consultam o banco na hora do pedido: chame dentro de <Suspense>.

import { and, asc, desc, eq, ilike, isNull, notInArray, or, sql } from "drizzle-orm";
import { connection } from "next/server";
import { PLATFORMS, type Platform } from "@/lib/config";
import { getDb, schema } from "@/lib/db";
import { getStreamerUserIds } from "@/lib/users";

export type LiveRow = typeof schema.liveStatus.$inferSelect;
export type StoreItem = typeof schema.storeItems.$inferSelect;

export async function getLiveStatuses(): Promise<Record<Platform, LiveRow | null>> {
  await connection();
  const db = await getDb();
  const rows = await db.select().from(schema.liveStatus);
  return Object.fromEntries(PLATFORMS.map((p) => [p, rows.find((r) => r.platform === p) ?? null])) as Record<
    Platform,
    LiveRow | null
  >;
}

export async function getStoreItems({ includeInactive = false } = {}): Promise<StoreItem[]> {
  await connection();
  const db = await getDb();
  return db
    .select()
    .from(schema.storeItems)
    .where(includeInactive ? undefined : eq(schema.storeItems.active, true))
    .orderBy(asc(schema.storeItems.sortOrder), asc(schema.storeItems.cost));
}

/** Quantas pessoas têm conta no site, sem a streamer (como no ranking). */
export async function getMemberCount(): Promise<number> {
  await connection();
  const db = await getDb();
  const streamer = await getStreamerUserIds();
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.users)
    .where(streamer.length ? notInArray(schema.users.id, streamer) : undefined);
  return row?.count ?? 0;
}

const minutesSum = sql<number>`coalesce(sum(${schema.watchTime.minutes}), 0)::int`;
const attendanceSum = sql<number>`coalesce(sum(${schema.attendance.minutes}), 0)::int`;

/** Ranking por tempo assistido (minutos em que a pessoa estava em pelo menos uma plataforma), sem a streamer. */
export async function getLeaderboard(limit = 50) {
  await connection();
  const db = await getDb();
  const streamer = await getStreamerUserIds();
  return db
    .select({
      id: schema.users.id,
      displayName: schema.users.displayName,
      avatarUrl: schema.users.avatarUrl,
      minutes: attendanceSum,
    })
    .from(schema.attendance)
    .innerJoin(schema.users, eq(schema.users.id, schema.attendance.userId))
    .where(streamer.length ? notInArray(schema.users.id, streamer) : undefined)
    .groupBy(schema.users.id)
    .orderBy(desc(attendanceSum))
    .limit(limit);
}

export async function getUserOverview(userId: string) {
  const db = await getDb();
  const [accounts, minutesByPlatform, [total], ledger, redemptions, extensionTokens] = await Promise.all([
    db.select().from(schema.accounts).where(eq(schema.accounts.userId, userId)),
    db
      .select({ platform: schema.watchTime.platform, minutes: minutesSum })
      .from(schema.watchTime)
      .where(eq(schema.watchTime.userId, userId))
      .groupBy(schema.watchTime.platform),
    db.select({ minutes: attendanceSum }).from(schema.attendance).where(eq(schema.attendance.userId, userId)),
    db
      .select()
      .from(schema.pointLedger)
      .where(eq(schema.pointLedger.userId, userId))
      .orderBy(desc(schema.pointLedger.updatedAt))
      .limit(20),
    db
      .select({
        id: schema.redemptions.id,
        itemName: schema.redemptions.itemName,
        cost: schema.redemptions.cost,
        status: schema.redemptions.status,
        userInput: schema.redemptions.userInput,
        createdAt: schema.redemptions.createdAt,
        chestOpeningId: schema.redemptions.chestOpeningId,
        chestName: schema.chestOpenings.chestName,
      })
      .from(schema.redemptions)
      .leftJoin(schema.chestOpenings, eq(schema.chestOpenings.id, schema.redemptions.chestOpeningId))
      .where(eq(schema.redemptions.userId, userId))
      .orderBy(desc(schema.redemptions.createdAt))
      .limit(20),
    db
      .select()
      .from(schema.extensionTokens)
      .where(eq(schema.extensionTokens.userId, userId))
      .orderBy(desc(schema.extensionTokens.createdAt)),
  ]);
  const minutes = Object.fromEntries(PLATFORMS.map((p) => [p, 0])) as Record<Platform, number>;
  for (const row of minutesByPlatform) minutes[row.platform] = row.minutes;
  return { accounts, minutes, totalMinutes: total?.minutes ?? 0, ledger, redemptions, extensionTokens };
}

export async function getAdminOverview() {
  await connection();
  const db = await getDb();
  const [pending, recent, connections, [lastTick], [openStream], [totals]] = await Promise.all([
    db
      .select({
        id: schema.redemptions.id,
        itemName: schema.redemptions.itemName,
        cost: schema.redemptions.cost,
        userInput: schema.redemptions.userInput,
        createdAt: schema.redemptions.createdAt,
        userName: schema.users.displayName,
        userAvatar: schema.users.avatarUrl,
        chestOpeningId: schema.redemptions.chestOpeningId,
        chestName: schema.chestOpenings.chestName,
      })
      .from(schema.redemptions)
      .innerJoin(schema.users, eq(schema.users.id, schema.redemptions.userId))
      .leftJoin(schema.chestOpenings, eq(schema.chestOpenings.id, schema.redemptions.chestOpeningId))
      .where(eq(schema.redemptions.status, "pending"))
      .orderBy(asc(schema.redemptions.createdAt)),
    db
      .select({
        id: schema.redemptions.id,
        itemName: schema.redemptions.itemName,
        status: schema.redemptions.status,
        updatedAt: schema.redemptions.updatedAt,
        userName: schema.users.displayName,
      })
      .from(schema.redemptions)
      .innerJoin(schema.users, eq(schema.users.id, schema.redemptions.userId))
      .where(sql`${schema.redemptions.status} <> 'pending'`)
      .orderBy(desc(schema.redemptions.updatedAt))
      .limit(10),
    db
      .select({
        platform: schema.broadcasterConnections.platform,
        username: schema.broadcasterConnections.username,
        lastError: schema.broadcasterConnections.lastError,
        updatedAt: schema.broadcasterConnections.updatedAt,
      })
      .from(schema.broadcasterConnections),
    db.select().from(schema.ticks).orderBy(desc(schema.ticks.minute)).limit(1),
    db.select().from(schema.streams).where(isNull(schema.streams.endedAt)).orderBy(desc(schema.streams.id)).limit(1),
    db
      .select({
        users: sql<number>`count(*)::int`,
        points: sql<number>`coalesce(sum(${schema.users.points}), 0)::int`,
      })
      .from(schema.users),
  ]);
  return { pending, recent, connections, lastTick: lastTick ?? null, openStream: openStream ?? null, totals };
}

/** Busca pessoas pelo nome no site ou em qualquer plataforma conectada (painel: ajuste de pontos). */
export async function searchUsers(term: string) {
  const db = await getDb();
  const like = `%${term.replace(/[%_\\]/g, "\\$&")}%`;
  return db
    .selectDistinct({
      id: schema.users.id,
      displayName: schema.users.displayName,
      avatarUrl: schema.users.avatarUrl,
      points: schema.users.points,
    })
    .from(schema.users)
    .leftJoin(schema.accounts, eq(schema.accounts.userId, schema.users.id))
    .where(or(ilike(schema.users.displayName, like), ilike(schema.accounts.username, like)))
    .limit(10);
}

export async function getUserPublic(userId: string) {
  const db = await getDb();
  const [user] = await db.select().from(schema.users).where(and(eq(schema.users.id, userId)));
  return user ?? null;
}
