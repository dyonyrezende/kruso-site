"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { StoreError, redeemItem } from "@/lib/store";

export type RedeemState = { ok: boolean; message: string } | null;

export async function redeemAction(_prev: RedeemState, formData: FormData): Promise<RedeemState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Entre no site para resgatar." };

  const itemId = Number(formData.get("itemId"));
  if (!Number.isInteger(itemId)) return { ok: false, message: "Item inválido." };

  try {
    const result = await redeemItem(user.id, itemId, String(formData.get("input") ?? ""));
    refresh();
    return { ok: true, message: `Resgatado! 🎉 A streamer já recebeu seu pedido de “${result.itemName}”.` };
  } catch (err) {
    if (err instanceof StoreError) return { ok: false, message: err.message };
    console.error("[loja] resgate:", err);
    return { ok: false, message: "Não deu certo agora. Tente de novo em instantes." };
  }
}
