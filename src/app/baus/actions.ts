"use server";

import { getCurrentUser } from "@/lib/auth/session";
import type { PrizeKind } from "@/lib/chest-prizes";
import { ChestError, openChest, setRubiniNick } from "@/lib/chests";

export type OpenChestState =
  | { ok: true; prizeId: number; kind: PrizeKind; amount: number; points: number; redemptionId: number | null }
  | { ok: false; message: string };

/** Abre o baú e devolve o prêmio sorteado. O carrossel só mostra o resultado que vem daqui. */
export async function openChestAction(chestId: string): Promise<OpenChestState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Entre no site para abrir baús." };
  if (typeof chestId !== "string" || !/^[a-z0-9-]{1,40}$/.test(chestId)) return { ok: false, message: "Baú inválido." };
  try {
    const result = await openChest(user.id, chestId);
    return { ok: true, ...result };
  } catch (err) {
    if (err instanceof ChestError) return { ok: false, message: err.message };
    console.error("[baús] abrir:", err);
    return { ok: false, message: "Não deu certo agora. Tente de novo em instantes." };
  }
}

export type NickState = { ok: true; nick: string } | { ok: false; message: string };

/** Nick do char que recebe as Rubini Coins ganhas no baú. */
export async function saveRubiniNickAction(redemptionId: number, nick: string): Promise<NickState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Entre no site primeiro." };
  if (!Number.isInteger(redemptionId) || typeof nick !== "string") return { ok: false, message: "Pedido inválido." };
  try {
    return { ok: true, nick: await setRubiniNick(user.id, redemptionId, nick) };
  } catch (err) {
    if (err instanceof ChestError) return { ok: false, message: err.message };
    console.error("[baús] nick:", err);
    return { ok: false, message: "Não deu certo agora. Tente de novo em instantes." };
  }
}
