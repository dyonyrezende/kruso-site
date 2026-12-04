import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const PLATFORM_ENUM = ["twitch", "kick", "youtube"] as const;
const ts = (name: string) => timestamp(name, { withTimezone: true });

/* ------------------------------ Pessoas e contas ------------------------------ */

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  role: text("role", { enum: ["viewer", "admin"] }).notNull().default("viewer"),
  /** Saldo atual de pontos (o histórico fica em point_ledger). */
  points: integer("points").notNull().default(0),
  createdAt: ts("created_at").notNull().defaultNow(),
});

/** Contas de plataforma conectadas a um usuário do site (uma por plataforma). */
export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    platform: text("platform", { enum: PLATFORM_ENUM }).notNull(),
    platformUserId: text("platform_user_id").notNull(),
    username: text("username").notNull(),
    displayName: text("display_name").notNull(),
    avatarUrl: text("avatar_url"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("accounts_platform_user").on(t.platform, t.platformUserId),
    uniqueIndex("accounts_user_platform").on(t.userId, t.platform),
  ],
);

export const sessions = pgTable("sessions", {
  /** sha256 do token guardado no cookie. */
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: ts("expires_at").notNull(),
  createdAt: ts("created_at").notNull().defaultNow(),
});

/** Tokens da extensão "Alerta de Live" conectada à conta (para somar o tempo de quem assiste sem falar). */
export const extensionTokens = pgTable("extension_tokens", {
  /** sha256 do token entregue à extensão. */
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  createdAt: ts("created_at").notNull().defaultNow(),
  lastUsedAt: ts("last_used_at"),
});

/* --------------------------- Conexões da streamer --------------------------- */

/** Tokens das contas da streamer (ou moderação), usados para ler o chat e o status da live. */
export const broadcasterConnections = pgTable("broadcaster_connections", {
  platform: text("platform", { enum: PLATFORM_ENUM }).primaryKey(),
  platformUserId: text("platform_user_id").notNull(),
  username: text("username").notNull(),
  /** Criptografados com SESSION_SECRET (lib/crypto). */
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token"),
  expiresAt: ts("expires_at"),
  scopes: text("scopes").notNull().default(""),
  lastError: text("last_error"),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

/* ------------------------------ Lives e presença ------------------------------ */

export const liveStatus = pgTable("live_status", {
  platform: text("platform", { enum: PLATFORM_ENUM }).primaryKey(),
  isLive: boolean("is_live").notNull().default(false),
  title: text("title"),
  category: text("category"),
  viewerCount: integer("viewer_count"),
  startedAt: ts("started_at"),
  /** YouTube: ID do chat da transmissão ativa. */
  liveChatId: text("live_chat_id"),
  /** YouTube: ID do vídeo da transmissão ativa (a extensão usa para reconhecer a aba da live). */
  videoId: text("video_id"),
  error: text("error"),
  checkedAt: ts("checked_at"),
});

/** Uma "live" do ponto de vista do site: do momento em que alguma plataforma entra ao vivo até todas saírem. */
export const streams = pgTable("streams", {
  id: serial("id").primaryKey(),
  startedAt: ts("started_at").notNull(),
  lastLiveAt: ts("last_live_at").notNull(),
  endedAt: ts("ended_at"),
  /** Plataformas que estiveram ao vivo nesta live (ex: "twitch,kick"). */
  platforms: text("platforms").notNull().default(""),
});

/** Últimos sinais de presença: mensagens no chat (Kick/YouTube) e a extensão. */
export const presence = pgTable(
  "presence",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    platform: text("platform", { enum: PLATFORM_ENUM }).notNull(),
    source: text("source", { enum: ["chat", "extension"] }).notNull(),
    lastSeenAt: ts("last_seen_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.platform, t.source] })],
);

/** Minutos assistidos por pessoa, live e plataforma (para mostrar as horas de cada plataforma). */
export const watchTime = pgTable(
  "watch_time",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    streamId: integer("stream_id")
      .notNull()
      .references(() => streams.id, { onDelete: "cascade" }),
    platform: text("platform", { enum: PLATFORM_ENUM }).notNull(),
    minutes: integer("minutes").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.streamId, t.platform] }), index("watch_time_user").on(t.userId)],
);

/**
 * Minutos em que a pessoa estava em pelo menos uma plataforma, por live. É o "tempo assistido" do
 * ranking e do total da conta: assistir em duas plataformas ao mesmo tempo conta uma vez só.
 */
export const attendance = pgTable(
  "attendance",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    streamId: integer("stream_id")
      .notNull()
      .references(() => streams.id, { onDelete: "cascade" }),
    minutes: integer("minutes").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.streamId] }), index("attendance_user").on(t.userId)],
);

/** Minutos já processados pelo contador (evita contar o mesmo minuto duas vezes). */
export const ticks = pgTable("ticks", {
  minute: ts("minute").primaryKey(),
  viewers: integer("viewers").notNull().default(0),
});

/* ------------------------------- Pontos e loja ------------------------------- */

export const pointLedger = pgTable(
  "point_ledger",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    kind: text("kind", { enum: ["watch", "redeem", "refund", "adjust", "chest", "boost"] }).notNull(),
    description: text("description").notNull(),
    /** Agrupa os pontos de uma mesma live numa linha só (ex: "watch:12:<userId>"). */
    dedupeKey: text("dedupe_key").unique(),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [index("point_ledger_user").on(t.userId, t.createdAt)],
);

export const storeItems = pgTable("store_items", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  emoji: text("emoji").notNull().default("🎁"),
  /** Imagem do item ("/assets/arquivo.png" ou https://...). Quando existe, aparece no lugar do emoji. */
  imageUrl: text("image_url"),
  cost: integer("cost").notNull(),
  /** null = ilimitado. */
  stock: integer("stock"),
  /** Máximo de resgates por pessoa (null = sem limite). */
  perUserLimit: integer("per_user_limit"),
  /** Pede um texto ao resgatar (ex: nick no jogo). */
  inputLabel: text("input_label"),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const redemptions = pgTable(
  "redemptions",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    itemId: integer("item_id").references(() => storeItems.id, { onDelete: "set null" }),
    itemName: text("item_name").notNull(),
    cost: integer("cost").notNull(),
    status: text("status", { enum: ["pending", "delivered", "refunded"] }).notNull().default("pending"),
    /** Texto pedido ao resgatar. Nas Rubini Coins dos baús, o nick do char que recebe (informado depois do sorteio). */
    userInput: text("user_input"),
    /** Prêmio de baú (Rubini Coins): a abertura de onde veio. O custo é o preço do baú, devolvido se for cancelado. */
    chestOpeningId: integer("chest_opening_id").references(() => chestOpenings.id, { onDelete: "set null" }),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [index("redemptions_user").on(t.userId), index("redemptions_status").on(t.status)],
);

/* ---------------------------------- Baús ---------------------------------- */

export const PRIZE_KINDS = ["nothing", "boost", "rubini"] as const;

/** Baús abertos com Kruso Points. Os prêmios e as chances de cada um ficam em chest_prizes. */
export const chests = pgTable("chests", {
  /** "comum", "raro", "mistico", "diamante". */
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  imageUrl: text("image_url").notNull(),
  /** Preço em Kruso Points (definido no painel). */
  cost: integer("cost").notNull().default(0),
  /** Só aparece no site depois que a streamer define o preço e as chances. */
  active: boolean("active").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

export const chestPrizes = pgTable(
  "chest_prizes",
  {
    id: serial("id").primaryKey(),
    chestId: text("chest_id")
      .notNull()
      .references(() => chests.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: PRIZE_KINDS }).notNull(),
    /** Horas de boost ou quantidade de Rubini Coins (0 em "nada"). */
    amount: integer("amount").notNull().default(0),
    /** Chance em décimos de ponto percentual (555 = 55,5%). As de um baú precisam somar 1000 para ele ir ao ar. */
    chance: integer("chance").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("chest_prizes_chest").on(t.chestId)],
);

/** Cada baú aberto e o prêmio que saiu (o sorteio é feito no servidor). */
export const chestOpenings = pgTable(
  "chest_openings",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    chestId: text("chest_id")
      .notNull()
      .references(() => chests.id, { onDelete: "cascade" }),
    chestName: text("chest_name").notNull(),
    cost: integer("cost").notNull(),
    prizeId: integer("prize_id").references(() => chestPrizes.id, { onDelete: "set null" }),
    prizeKind: text("prize_kind", { enum: PRIZE_KINDS }).notNull(),
    prizeAmount: integer("prize_amount").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("chest_openings_user").on(t.userId, t.createdAt)],
);

/**
 * Kruso Points Boost ganhos nos baús. A pessoa ativa quando quiser (em Minha conta); ativo, cada minuto de live
 * assistida vale Kruso Points em dobro, até acabarem os minutos do boost. Um ativo por vez.
 */
export const boosts = pgTable(
  "boosts",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    minutes: integer("minutes").notNull(),
    minutesLeft: integer("minutes_left").notNull(),
    status: text("status", { enum: ["available", "active", "used"] }).notNull().default("available"),
    openingId: integer("opening_id").references(() => chestOpenings.id, { onDelete: "set null" }),
    createdAt: ts("created_at").notNull().defaultNow(),
    activatedAt: ts("activated_at"),
    finishedAt: ts("finished_at"),
  },
  (t) => [
    index("boosts_user").on(t.userId, t.status),
    uniqueIndex("boosts_one_active").on(t.userId).where(sql`${t.status} = 'active'`),
  ],
);

/** Configurações da streamer (linha única, id = 1). */
export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  pointsPerMinute: integer("points_per_minute").notNull().default(1),
  /** Por quantos minutos uma mensagem no chat da Kick/YouTube conta como presença. */
  chatWindowMinutes: integer("chat_window_minutes").notNull().default(10),
  /** Só em desenvolvimento: finge que todas as plataformas estão ao vivo. */
  simulateLive: boolean("simulate_live").notNull().default(false),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});
