"use server";

import { and, eq } from "drizzle-orm";
import { finish } from "@/lib/actions";
import { destroySession, requireUser } from "@/lib/auth/session";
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
