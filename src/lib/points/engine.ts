// Contador de pontos. Roda uma vez por minuto (lib/worker.ts):
//  1. atualiza o status da live em cada plataforma;
//  2. junta quem estava presente neste minuto:
//     - Twitch: lista de quem está conectado ao chat (inclui quem assiste sem falar);
//     - Kick e YouTube: quem mandou mensagem no chat nos últimos N minutos;
//     - todas: quem está com a live aberta e a extensão conectada;
//  3. tira a streamer (ela não pontua na própria live);
//  4. soma 1 minuto em cada plataforma onde a pessoa estava e dá os pontos UMA vez por minuto
//     (assistir em duas plataformas ao mesmo tempo não conta em dobro);
//  5. quem tem um Kruso Points Boost ativo ganha os pontos do minuto em dobro (lib/chests.ts).
// Cada minuto é processado uma única vez (tabela ticks), mesmo com mais de um worker rodando.

import { and, desc, eq, gte, inArray, isNull, or, sql } from "drizzle-orm";
import { DEV_TOOLS, PLATFORMS, type Platform } from "@/lib/config";
import { getDb, schema, type DB } from "@/lib/db";
import { getKickLive } from "@/lib/platforms/kick";
import { getTwitchChatterIds, getTwitchLive } from "@/lib/platforms/twitch";
import { NotConfiguredError, type LiveInfo } from "@/lib/platforms/types";
import { getYoutubeLive } from "@/lib/platforms/youtube";
import { getStreamerUserIds } from "@/lib/users";
import { usersForPlatformIds } from "./presence";
import { getSettings, type Settings } from "./settings";

/** Se todas as plataformas ficarem offline por mais que isso, a live é encerrada. */
const STREAM_GAP_MS = 15 * 60 * 1000;
/** Live simulada (só em desenvolvimento): ID de vídeo do YouTube fictício, para testar a extensão. */
export const SIMULATED_YOUTUBE_VIDEO_ID = "aoVivoTeste";
/** A extensão manda um sinal por minuto; esta folga tolera atrasos. */
const EXTENSION_WINDOW_MS = 150 * 1000;
const CHUNK = 500;

export function floorToMinute(d: Date): Date {
  return new Date(Math.floor(d.getTime() / 60_000) * 60_000);
}

/* ----------------------------- Status das lives ----------------------------- */

const FETCHERS: Record<Platform, () => Promise<LiveInfo & { connected?: boolean }>> = {
  twitch: getTwitchLive,
  kick: getKickLive,
  youtube: getYoutubeLive,
};

export async function refreshLiveStatus(settings: Settings, now = new Date()): Promise<Record<Platform, boolean>> {
  const db = await getDb();
  const previous = new Map((await db.select().from(schema.liveStatus)).map((r) => [r.platform, r]));
  const simulate = DEV_TOOLS && settings.simulateLive;
  const results = await Promise.allSettled(PLATFORMS.map((p) => (simulate ? Promise.resolve(null) : FETCHERS[p]())));
  const live = {} as Record<Platform, boolean>;

  for (const [i, platform] of PLATFORMS.entries()) {
    const prev = previous.get(platform);
    const result = results[i];
    let row: Omit<typeof schema.liveStatus.$inferInsert, "platform">;

    if (simulate) {
      row = {
        isLive: true,
        title: "Live de teste 💗",
        category: "Só na conversa",
        viewerCount: 42,
        startedAt: prev?.isLive && prev.startedAt ? prev.startedAt : now,
        liveChatId: null,
        videoId: platform === "youtube" ? SIMULATED_YOUTUBE_VIDEO_ID : null,
        error: null,
      };
    } else if (result.status === "fulfilled" && result.value) {
      const info = result.value;
      row = {
        isLive: info.isLive,
        title: info.title ?? null,
        category: info.category ?? null,
        viewerCount: info.viewerCount ?? null,
        startedAt: info.startedAt ?? null,
        liveChatId: info.liveChatId ?? null,
        videoId: info.videoId ?? null,
        error: info.connected === false ? "Canal não conectado no painel" : null,
      };
    } else {
      const err = result.status === "rejected" ? result.reason : null;
      const notConfigured = err instanceof NotConfiguredError;
      if (!notConfigured) console.warn(`[pontos] status ${platform}:`, err);
      // Falha pontual: mantém o último status conhecido.
      row = {
        isLive: notConfigured ? false : (prev?.isLive ?? false),
        title: prev?.title ?? null,
        category: prev?.category ?? null,
        viewerCount: prev?.viewerCount ?? null,
        startedAt: prev?.startedAt ?? null,
        liveChatId: prev?.liveChatId ?? null,
        videoId: prev?.videoId ?? null,
        error: notConfigured ? "Não configurado" : String((err as Error)?.message ?? err),
      };
    }

    await db
      .insert(schema.liveStatus)
      .values({ platform, ...row, checkedAt: now })
      .onConflictDoUpdate({ target: schema.liveStatus.platform, set: { ...row, checkedAt: now } });
    live[platform] = Boolean(row.isLive);
  }
  return live;
}

/* --------------------------------- Lives --------------------------------- */

async function trackStream(db: DB, livePlatforms: Platform[], minute: Date) {
  const [open] = await db
    .select()
    .from(schema.streams)
    .where(isNull(schema.streams.endedAt))
    .orderBy(desc(schema.streams.id))
    .limit(1);
  const recent = open && minute.getTime() - open.lastLiveAt.getTime() <= STREAM_GAP_MS;

  if (!livePlatforms.length) {
    if (open && !recent) {
      await db.update(schema.streams).set({ endedAt: open.lastLiveAt }).where(eq(schema.streams.id, open.id));
    }
    return null;
  }

  if (open && recent) {
    const platforms = [...new Set([...open.platforms.split(",").filter(Boolean), ...livePlatforms])].join(",");
    await db.update(schema.streams).set({ lastLiveAt: minute, platforms }).where(eq(schema.streams.id, open.id));
    return open;
  }
  if (open) {
    await db.update(schema.streams).set({ endedAt: open.lastLiveAt }).where(eq(schema.streams.id, open.id));
  }
  const [created] = await db
    .insert(schema.streams)
    .values({ startedAt: minute, lastLiveAt: minute, platforms: livePlatforms.join(",") })
    .returning();
  return created;
}

/* ------------------------------- O minuto ------------------------------- */

export type TickResult =
  | { status: "ja_processado" }
  | { status: "offline" }
  | { status: "ok"; viewers: number; livePlatforms: Platform[]; twitchChatters: number | null };

export async function runTick(now = new Date()): Promise<TickResult> {
  const db = await getDb();
  const minute = floorToMinute(now);

  const claimed = await db.insert(schema.ticks).values({ minute }).onConflictDoNothing().returning();
  if (!claimed.length) return { status: "ja_processado" };

  const settings = await getSettings();
  const live = await refreshLiveStatus(settings, now);
  const livePlatforms = PLATFORMS.filter((p) => live[p]);
  const stream = await trackStream(db, livePlatforms, minute);
  if (!stream) return { status: "offline" };

  const present = new Map<string, Set<Platform>>();
  const add = (userId: string, platform: Platform) => {
    if (!present.has(userId)) present.set(userId, new Set());
    present.get(userId)!.add(platform);
  };

  let twitchChatters: number | null = null; // null: a lista não foi lida
  if (live.twitch && !(DEV_TOOLS && settings.simulateLive)) {
    try {
      const ids = await getTwitchChatterIds();
      twitchChatters = ids.length;
      for (const userId of await usersForPlatformIds("twitch", ids)) add(userId, "twitch");
    } catch (err) {
      console.warn("[pontos] chatters da Twitch:", (err as Error).message);
    }
  }

  const chatSince = new Date(minute.getTime() - settings.chatWindowMinutes * 60_000);
  const extensionSince = new Date(minute.getTime() - EXTENSION_WINDOW_MS);
  const rows = await db
    .select({ userId: schema.presence.userId, platform: schema.presence.platform })
    .from(schema.presence)
    .where(
      and(
        inArray(schema.presence.platform, livePlatforms),
        or(
          and(eq(schema.presence.source, "chat"), gte(schema.presence.lastSeenAt, chatSince)),
          and(eq(schema.presence.source, "extension"), gte(schema.presence.lastSeenAt, extensionSince)),
        ),
      ),
    );
  for (const r of rows) add(r.userId, r.platform);
  for (const id of await getStreamerUserIds()) present.delete(id);

  await credit(db, stream, present, settings.pointsPerMinute, minute);
  await db.update(schema.ticks).set({ viewers: present.size }).where(eq(schema.ticks.minute, minute));
  return { status: "ok", viewers: present.size, livePlatforms, twitchChatters };
}

const dateFmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });

async function credit(
  db: DB,
  stream: typeof schema.streams.$inferSelect,
  present: Map<string, Set<Platform>>,
  pointsPerMinute: number,
  minute: Date,
) {
  if (!present.size) return;
  const description = `Assistiu à live de ${dateFmt.format(stream.startedAt)}`;
  const watchRows = [...present].flatMap(([userId, platforms]) =>
    [...platforms].map((platform) => ({ userId, streamId: stream.id, platform, minutes: 1 })),
  );
  const userIds = [...present.keys()];

  await db.transaction(async (tx) => {
    for (let i = 0; i < watchRows.length; i += CHUNK) {
      await tx
        .insert(schema.watchTime)
        .values(watchRows.slice(i, i + CHUNK))
        .onConflictDoUpdate({
          target: [schema.watchTime.userId, schema.watchTime.streamId, schema.watchTime.platform],
          set: { minutes: sql`${schema.watchTime.minutes} + 1` },
        });
    }
    for (let i = 0; i < userIds.length; i += CHUNK) {
      await tx
        .insert(schema.attendance)
        .values(userIds.slice(i, i + CHUNK).map((userId) => ({ userId, streamId: stream.id, minutes: 1 })))
        .onConflictDoUpdate({
          target: [schema.attendance.userId, schema.attendance.streamId],
          set: { minutes: sql`${schema.attendance.minutes} + 1` },
        });
    }
    if (pointsPerMinute <= 0) return;
    for (let i = 0; i < userIds.length; i += CHUNK) {
      const chunk = userIds.slice(i, i + CHUNK);
      await tx
        .insert(schema.pointLedger)
        .values(
          chunk.map((userId) => ({
            userId,
            amount: pointsPerMinute,
            kind: "watch" as const,
            description,
            dedupeKey: `watch:${stream.id}:${userId}`,
            createdAt: minute,
            updatedAt: minute,
          })),
        )
        .onConflictDoUpdate({
          target: schema.pointLedger.dedupeKey,
          set: { amount: sql`${schema.pointLedger.amount} + ${pointsPerMinute}`, updatedAt: minute },
        });
      await tx
        .update(schema.users)
        .set({ points: sql`${schema.users.points} + ${pointsPerMinute}` })
        .where(inArray(schema.users.id, chunk));
      await creditBoosts(tx, stream, chunk, pointsPerMinute, minute);
    }
  });
}

/**
 * Kruso Points Boost: quem tem um boost ativo e estava presente neste minuto ganha os Kruso Points do minuto de
 * novo (em dobro, no total) e gasta 1 minuto do boost. Quando os minutos acabam, o boost vira "usado".
 */
async function creditBoosts(
  tx: Parameters<Parameters<DB["transaction"]>[0]>[0],
  stream: typeof schema.streams.$inferSelect,
  userIds: string[],
  pointsPerMinute: number,
  minute: Date,
) {
  const endsNow = sql`${schema.boosts.minutesLeft} <= 1`;
  const boosted = await tx
    .update(schema.boosts)
    .set({
      minutesLeft: sql`${schema.boosts.minutesLeft} - 1`,
      status: sql`case when ${endsNow} then 'used' else 'active' end`,
      finishedAt: sql`case when ${endsNow} then ${minute.toISOString()}::timestamptz else null end`,
    })
    .where(and(eq(schema.boosts.status, "active"), inArray(schema.boosts.userId, userIds)))
    .returning({ userId: schema.boosts.userId });
  if (!boosted.length) return;

  const ids = boosted.map((b) => b.userId);
  await tx
    .insert(schema.pointLedger)
    .values(
      ids.map((userId) => ({
        userId,
        amount: pointsPerMinute,
        kind: "boost" as const,
        description: `Kruso Points Boost na live de ${dateFmt.format(stream.startedAt)}`,
        dedupeKey: `boost:${stream.id}:${userId}`,
        createdAt: minute,
        updatedAt: minute,
      })),
    )
    .onConflictDoUpdate({
      target: schema.pointLedger.dedupeKey,
      set: { amount: sql`${schema.pointLedger.amount} + ${pointsPerMinute}`, updatedAt: minute },
    });
  await tx
    .update(schema.users)
    .set({ points: sql`${schema.users.points} + ${pointsPerMinute}` })
    .where(inArray(schema.users.id, ids));
}
