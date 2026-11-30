// Conexão da extensão "Alerta de Live" com a conta do site.
//
// Fluxo (chrome.identity.launchWebAuthFlow na extensão):
//  1. a extensão abre /extensao/conectar?redirect_uri=https://<id-da-extensao>.chromiumapp.org/&state=...
//  2. a pessoa entra no site (se precisar) e clica em "Autorizar";
//  3. o site redireciona para redirect_uri#token=...&state=... e a extensão guarda o token;
//  4. a cada minuto, com a live TOCANDO numa aba (vídeo não pausado e com o tempo avançando), a extensão chama
//     POST /api/extensao/heartbeat com "Authorization: Bearer <token>" e { "platforms": ["twitch", "kick", "youtube"] };
//  5. ao desconectar pela extensão, ela chama DELETE /api/extensao/me e o token deixa de valer.

import { eq } from "drizzle-orm";
import { DEV_TOOLS, EXTENSION_IDS } from "@/lib/config";
import { randomToken, sha256 } from "@/lib/crypto";
import { getDb, schema } from "@/lib/db";

/** Só devolve o token para o endereço da extensão oficial (evita que outro site roube o token). */
export function isAllowedRedirect(redirectUri: string | null): redirectUri is string {
  if (!redirectUri) return false;
  try {
    const url = new URL(redirectUri);
    const match = url.protocol === "https:" && url.hostname.match(/^([a-p]{32})\.chromiumapp\.org$/);
    if (!match) return false;
    return EXTENSION_IDS.includes(match[1]) || (DEV_TOOLS && EXTENSION_IDS.length === 0);
  } catch {
    return false;
  }
}

export async function createExtensionToken(userId: string, label: string) {
  const db = await getDb();
  const token = `ck_${randomToken(32)}`;
  await db.insert(schema.extensionTokens).values({ id: sha256(token), userId, label });
  return token;
}

function bearerToken(req: Request) {
  return req.headers.get("authorization")?.match(/^Bearer\s+(ck_[\w-]+)$/)?.[1] ?? null;
}

/** Apaga o token usado na requisição (a extensão desconectou). Devolve false se ele não existia. */
export async function revokeExtensionRequestToken(req: Request) {
  const token = bearerToken(req);
  if (!token) return false;
  const db = await getDb();
  const removed = await db
    .delete(schema.extensionTokens)
    .where(eq(schema.extensionTokens.id, sha256(token)))
    .returning({ id: schema.extensionTokens.id });
  return removed.length > 0;
}

/** Valida o "Authorization: Bearer ..." da extensão e devolve o dono do token. */
export async function userFromExtensionRequest(req: Request) {
  const token = bearerToken(req);
  if (!token) return null;
  const db = await getDb();
  const [row] = await db
    .select({ tokenId: schema.extensionTokens.id, lastUsedAt: schema.extensionTokens.lastUsedAt, user: schema.users })
    .from(schema.extensionTokens)
    .innerJoin(schema.users, eq(schema.users.id, schema.extensionTokens.userId))
    .where(eq(schema.extensionTokens.id, sha256(token)));
  if (!row) return null;
  if (!row.lastUsedAt || Date.now() - row.lastUsedAt.getTime() > 5 * 60 * 1000) {
    await db.update(schema.extensionTokens).set({ lastUsedAt: new Date() }).where(eq(schema.extensionTokens.id, row.tokenId));
  }
  return row.user;
}
