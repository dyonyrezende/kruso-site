"use server";

import { and, eq } from "drizzle-orm";
import { finish } from "@/lib/actions";
import { destroySession, requireUser } from "@/lib/auth/session";
import { ChestError, activateBoost, setRubiniNick } from "@/lib/chests";
import { isPlatform } from "@/lib/config";
import { getDb, schema } from "@/lib/db";
import { AccountError, deleteUser, unlinkAccount } from "@/lib/users";

export async function unlinkAction(formData: FormData) {
  const user = await requireUser();
  const platform = formData.get("platform");
  if (!isPlatform(platform)) return;
  try {
    await unlinkAccount(user.id, platform);
  } catch (err) {
    if (err instanceof AccountError) finish(`/conta?erro=${err.code}`);
    throw err;
  }
  finish("/conta?ok=desconectado");
}

export async function revokeExtensionAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const db = await getDb();
  await db
    .delete(schema.extensionTokens)
    .where(and(eq(schema.extensionTokens.id, id), eq(schema.extensionTokens.userId, user.id)));
  finish("/conta?ok=extensao_removida");
}

export async function activateBoostAction(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  try {
    await activateBoost(user.id, id);
  } catch (err) {
    if (err instanceof ChestError) finish(`/conta?erro=falha&detalhe=${encodeURIComponent(err.message)}#boosts`);
    throw err;
  }
  finish("/conta?ok=boost_ativado#boosts");
}

export async function rubiniNickAction(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  try {
    await setRubiniNick(user.id, id, String(formData.get("nick") ?? ""));
  } catch (err) {
    if (err instanceof ChestError) finish(`/conta?erro=falha&detalhe=${encodeURIComponent(err.message)}#resgates`);
    throw err;
  }
  finish("/conta?ok=nick_salvo#resgates");
}

export async function logoutAction() {
  await destroySession();
  finish("/");
}

export async function deleteAccountAction(formData: FormData) {
  const user = await requireUser();
  if (formData.get("confirm") !== "EXCLUIR") finish("/conta?erro=falha&detalhe=Digite EXCLUIR para confirmar.");
  await destroySession();
  await deleteUser(user.id);
  finish("/");
}
