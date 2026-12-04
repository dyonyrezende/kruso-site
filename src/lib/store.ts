import { and, eq, gte, isNotNull, isNull, ne, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";

export class StoreError extends Error {}

/** Resgata um item: tudo ou nada (pontos, estoque, resgate e histórico na mesma transação). */
export async function redeemItem(userId: string, itemId: number, input: string) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const [item] = await tx.select().from(schema.storeItems).where(eq(schema.storeItems.id, itemId)).for("update");
    if (!item || !item.active) throw new StoreError("Esse item não está mais disponível.");

    const text = input.trim().slice(0, 200);
    if (item.inputLabel && !text) throw new StoreError(`Preencha o campo “${item.inputLabel}”.`);
    if (item.stock !== null && item.stock <= 0) throw new StoreError("Esse item esgotou. 🥺");

    if (item.perUserLimit !== null) {
      const [{ count }] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.redemptions)
        .where(
          and(
            eq(schema.redemptions.userId, userId),
            eq(schema.redemptions.itemId, item.id),
            ne(schema.redemptions.status, "refunded"),
          ),
        );
      if (count >= item.perUserLimit) throw new StoreError("Você já resgatou esse item o máximo de vezes.");
    }

    const [paid] = await tx
      .update(schema.users)
      .set({ points: sql`${schema.users.points} - ${item.cost}` })
      .where(and(eq(schema.users.id, userId), gte(schema.users.points, item.cost)))
      .returning({ points: schema.users.points });
    if (!paid) throw new StoreError("Você ainda não tem Kruso Points suficientes para esse item.");

    if (item.stock !== null) {
      await tx
        .update(schema.storeItems)
        .set({ stock: sql`${schema.storeItems.stock} - 1` })
        .where(eq(schema.storeItems.id, item.id));
    }
    await tx.insert(schema.redemptions).values({
      userId,
      itemId: item.id,
      itemName: item.name,
      cost: item.cost,
      userInput: text || null,
    });
    await tx.insert(schema.pointLedger).values({
      userId,
      amount: -item.cost,
      kind: "redeem",
      description: `Resgate: ${item.name}`,
    });
    return { itemName: item.name, points: paid.points };
  });
}

/** Marca como entregue. Rubini Coins de baú só depois que a pessoa informou o nick do char. */
export async function markDelivered(redemptionId: number) {
  const db = await getDb();
  await db
    .update(schema.redemptions)
    .set({ status: "delivered", updatedAt: new Date() })
    .where(
      and(
        eq(schema.redemptions.id, redemptionId),
        eq(schema.redemptions.status, "pending"),
        or(isNull(schema.redemptions.chestOpeningId), isNotNull(schema.redemptions.userInput)),
      ),
    );
}

/** Cancela um resgate pendente e devolve os pontos (e o estoque). */
export async function refundRedemption(redemptionId: number) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [r] = await tx
      .update(schema.redemptions)
      .set({ status: "refunded", updatedAt: new Date() })
      .where(and(eq(schema.redemptions.id, redemptionId), eq(schema.redemptions.status, "pending")))
      .returning();
    if (!r) return;
    await tx
      .update(schema.users)
      .set({ points: sql`${schema.users.points} + ${r.cost}` })
      .where(eq(schema.users.id, r.userId));
    await tx.insert(schema.pointLedger).values({
      userId: r.userId,
      amount: r.cost,
      kind: "refund",
      description: `Devolução: ${r.itemName}`,
    });
    if (r.itemId !== null) {
      await tx
        .update(schema.storeItems)
        .set({ stock: sql`${schema.storeItems.stock} + 1` })
        .where(and(eq(schema.storeItems.id, r.itemId), sql`${schema.storeItems.stock} is not null`));
    }
  });
}

/** Ajuste manual pela streamer (bônus ou correção). */
export async function adjustPoints(userId: string, amount: number, reason: string) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [u] = await tx
      .update(schema.users)
      .set({ points: sql`${schema.users.points} + ${amount}` })
      .where(and(eq(schema.users.id, userId), gte(sql`${schema.users.points} + ${amount}`, 0)))
      .returning({ id: schema.users.id });
    if (!u) throw new StoreError("O saldo não pode ficar negativo.");
    await tx.insert(schema.pointLedger).values({ userId, amount, kind: "adjust", description: reason || "Ajuste da streamer" });
  });
}
