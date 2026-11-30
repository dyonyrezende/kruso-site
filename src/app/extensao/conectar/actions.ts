"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { createExtensionToken, isAllowedRedirect } from "@/lib/extension";

export async function authorizeExtensionAction(formData: FormData) {
  const redirectUri = String(formData.get("redirect_uri") ?? "");
  const state = String(formData.get("state") ?? "").slice(0, 200);
  const user = await requireUser(`/extensao/conectar?redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(state)}`);
  if (!isAllowedRedirect(redirectUri)) redirect("/conta?erro=extensao_invalida");

  const token = await createExtensionToken(user.id, "Alerta de Live (navegador)");
  const target = new URL(redirectUri);
  target.hash = new URLSearchParams({ token, state }).toString();
  redirect(target.toString());
}
