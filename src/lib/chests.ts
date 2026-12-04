// Baús: a pessoa paga com Kruso Points, o servidor sorteia o prêmio pelas chances do painel e entrega:
//  - Kruso Points Boost: vai para a conta, para a pessoa ativar quando quiser (Minha conta);
//  - Rubini Coins: viram um resgate pendente, que a streamer entrega no char que a pessoa informar (nick). O resgate
//    guarda o preço do baú: se a streamer cancelar, os Kruso Points voltam;
//  - nada: só o registro da abertura.

import { randomInt } from "node:crypto";
import { and, asc, desc, eq, gte, inArray, isNotNull, ne, sql } from "drizzle-orm";
import { connection } from "next/server";
import { CHANCE_TOTAL, prizeTitle, type ChestView, type PrizeKind } from "@/lib/chest-prizes";
import { getDb, schema } from "@/lib/db";

export class ChestError extends Error {}

export type ChestRow = typeof schema.chests.$inferSelect & { prizes: (typeof schema.chestPrizes.$inferSelect)[] };

/** Baús com os prêmios. Sem includeInactive, só os que estão no ar. */
export async function getChests({ includeInactive = false } = {}): Promise<ChestRow[]> {
  await connection();
  const db = await getDb();
  const chests = await db
    .select()
    .from(schema.chests)
    .where(includeInactive ? undefined : eq(schema.chests.active, true))
    .orderBy(asc(schema.chests.sortOrder));
  if (!chests.length) return [];
  const prizes = await db
    .select()
    .from(schema.chestPrizes)
    .where(inArray(schema.chestPrizes.chestId, chests.map((c) => c.id)))
    .orderBy(asc(schema.chestPrizes.sortOrder), asc(schema.chestPrizes.id));
  return chests.map((c) => ({ ...c, prizes: prizes.filter((p) => p.chestId === c.id) }));
}

/** O que a página dos baús precisa (sem nada interno). */
export function toChestView(c: ChestRow): ChestView {
  return {
    id: c.id,
    name: c.name,
    imageUrl: c.imageUrl,
    cost: c.cost,
    prizes: c.prizes.map((p) => ({ id: p.id, kind: p.kind, amount: p.amount, chance: p.chance })),
  };
}

/** Sorteia pelo peso das chances (crypto: ninguém consegue prever o resultado). */
function draw<T extends { chance: number }>(prizes: T[]): T {
  const total = prizes.reduce((s, p) => s + Math.max(0, p.chance), 0);
  let r = randomInt(total);
  for (const p of prizes) {
    r -= Math.max(0, p.chance);
    if (r < 0) return p;
  }
  return prizes[prizes.length - 1];
}

export type OpenResult = {
  prizeId: number;
  kind: PrizeKind;
  amount: number;
  points: number;
  /** Rubini Coins: o resgate criado, para a pessoa informar o nick do char. */
  redemptionId: number | null;
};

/** Abre um baú: tudo ou nada (Kruso Points, abertura, prêmio e histórico na mesma transação). */
export async function openChest(userId: string, chestId: string): Promise<OpenResult> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const [chest] = await tx.select().from(schema.chests).where(eq(schema.chests.id, chestId));
    if (!chest || !chest.active) throw new ChestError("Esse baú não está disponível agora.");
    const prizes = await tx.select().from(schema.chestPrizes).where(eq(schema.chestPrizes.chestId, chest.id));
    const total = prizes.reduce((s, p) => s + Math.max(0, p.chance), 0);
    if (!prizes.length || total !== CHANCE_TOTAL || chest.cost < 1) throw new ChestError("Esse baú não está disponível agora.");

    const [paid] = await tx
      .update(schema.users)
      .set({ points: sql`${schema.users.points} - ${chest.cost}` })
      .where(and(eq(schema.users.id, userId), gte(schema.users.points, chest.cost)))
      .returning({ points: schema.users.points });
    if (!paid) throw new ChestError("Você ainda não tem Kruso Points suficientes para abrir esse baú.");

    const prize = draw(prizes);
    await tx.insert(schema.pointLedger).values({
      userId,
      amount: -chest.cost,
      kind: "chest",
      description: `Baú ${chest.name}: ${prizeTitle(prize.kind, prize.amount).toLowerCase()}`,
    });
    const [opening] = await tx
      .insert(schema.chestOpenings)
      .values({
        userId,
        chestId: chest.id,
        chestName: chest.name,
        cost: chest.cost,
        prizeId: prize.id,
        prizeKind: prize.kind,
        prizeAmount: prize.amount,
      })
      .returning({ id: schema.chestOpenings.id });

    let redemptionId: number | null = null;
    if (prize.kind === "boost") {
      const minutes = prize.amount * 60;
      await tx.insert(schema.boosts).values({ userId, minutes, minutesLeft: minutes, openingId: opening.id });
    } else if (prize.kind === "rubini") {
      // Entregue pela streamer como um resgate da lojinha, no char que a pessoa informar (o nick vem depois).
      // O custo é o preço do baú: se a streamer cancelar, a devolução devolve esses Kruso Points.
      const [redemption] = await tx
        .insert(schema.redemptions)
        .values({
          userId,
          itemId: null,
          itemName: prizeTitle(prize.kind, prize.amount),
          cost: chest.cost,
          userInput: null,
          chestOpeningId: opening.id,
        })
        .returning({ id: schema.redemptions.id });
      redemptionId = redemption.id;
    }
    return { prizeId: prize.id, kind: prize.kind, amount: prize.amount, points: paid.points, redemptionId };
  });
}

/* --------------------------------- Rubini Coins --------------------------------- */

export const NICK_MAX = 60;

/** Guarda (ou corrige) o nick do char que recebe as Rubini Coins, enquanto o prêmio não foi entregue. */
export async function setRubiniNick(userId: string, redemptionId: number, nick: string): Promise<string> {
  const clean = nick.trim().replace(/\s+/g, " ").slice(0, NICK_MAX);
  if (!clean) throw new ChestError("Informe o nick do char que vai receber as Rubini Coins.");
  const db = await getDb();
  const [done] = await db
    .update(schema.redemptions)
    .set({ userInput: clean, updatedAt: new Date() })
    .where(
      and(
        eq(schema.redemptions.id, redemptionId),
        eq(schema.redemptions.userId, userId),
        eq(schema.redemptions.status, "pending"),
        isNotNull(schema.redemptions.chestOpeningId),
      ),
    )
    .returning({ id: schema.redemptions.id });
  if (!done) throw new ChestError("Esse prêmio não está mais esperando entrega.");
  return clean;
}

/** Último nick informado pela pessoa (para já vir preenchido no próximo prêmio). */
export async function getLastRubiniNick(userId: string): Promise<string> {
  const db = await getDb();
  const [row] = await db
    .select({ nick: schema.redemptions.userInput })
    .from(schema.redemptions)
    .where(
      and(
        eq(schema.redemptions.userId, userId),
        isNotNull(schema.redemptions.chestOpeningId),
        isNotNull(schema.redemptions.userInput),
      ),
    )
    .orderBy(desc(schema.redemptions.updatedAt))
    .limit(1);
  return row?.nick ?? "";
}

/* ------------------------------------ Boosts ------------------------------------ */

export async function getUserBoosts(userId: string) {
  const db = await getDb();
  const [open, [used]] = await Promise.all([
    db
      .select()
      .from(schema.boosts)
      .where(and(eq(schema.boosts.userId, userId), ne(schema.boosts.status, "used")))
      .orderBy(desc(schema.boosts.status), asc(schema.boosts.createdAt)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.boosts)
      .where(and(eq(schema.boosts.userId, userId), eq(schema.boosts.status, "used"))),
  ]);
  return {
    active: open.find((b) => b.status === "active") ?? null,
    available: open.filter((b) => b.status === "available"),
    usedCount: used?.count ?? 0,
  };
}

/** Ativa um boost da pessoa. Um por vez: o próximo só depois que o atual acabar. */
export async function activateBoost(userId: string, boostId: number) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [active] = await tx
      .select({ id: schema.boosts.id })
      .from(schema.boosts)
      .where(and(eq(schema.boosts.userId, userId), eq(schema.boosts.status, "active")));
    if (active) throw new ChestError("Você já tem um boost ativo. Ative o próximo quando ele acabar.");
    const [done] = await tx
      .update(schema.boosts)
      .set({ status: "active", activatedAt: new Date() })
      .where(and(eq(schema.boosts.id, boostId), eq(schema.boosts.userId, userId), eq(schema.boosts.status, "available")))
      .returning({ id: schema.boosts.id });
    if (!done) throw new ChestError("Esse boost não está mais disponível.");
  });
}

/* ------------------------------------ Painel ------------------------------------ */

/** Salva preço, chances e se o baú está no ar. Para ir ao ar: preço maior que zero e chances somando 100%. */
export async function saveChest(chestId: string, values: { cost: number; active: boolean; chances: Map<number, number> }) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const prizes = await tx.select().from(schema.chestPrizes).where(eq(schema.chestPrizes.chestId, chestId));
    if (!prizes.length) throw new ChestError("Baú não encontrado.");
    const chances = prizes.map((p) => values.chances.get(p.id) ?? p.chance);
    if (chances.some((c) => c < 0 || c > CHANCE_TOTAL)) throw new ChestError("Cada chance precisa ficar entre 0% e 100%.");
    const total = chances.reduce((a, b) => a + b, 0);
    if (values.active && values.cost < 1) throw new ChestError("Para colocar o baú no site, defina um preço maior que zero.");
    if (values.active && total !== CHANCE_TOTAL) {
      throw new ChestError(`Para colocar o baú no site, as chances precisam somar 100% (agora somam ${(total / 10).toLocaleString("pt-BR")}%).`);
    }
    for (const [i, p] of prizes.entries()) {
      if (chances[i] !== p.chance) await tx.update(schema.chestPrizes).set({ chance: chances[i] }).where(eq(schema.chestPrizes.id, p.id));
    }
    await tx
      .update(schema.chests)
      .set({ cost: values.cost, active: values.active, updatedAt: new Date() })
      .where(eq(schema.chests.id, chestId));
  });
}
