// Volta do OAuth: entra no site, conecta mais uma plataforma ou salva a conexão do canal da streamer.
import { NextResponse, connection, type NextRequest } from "next/server";
import { createSession, getCurrentUser } from "@/lib/auth/session";
import { OAuthError, PROVIDERS, exchangeCode, redirectUri, type Intent } from "@/lib/auth/providers";
import { SITE_URL, isPlatform, type Platform } from "@/lib/config";
import { unsign } from "@/lib/crypto";
import { saveBroadcasterConnection } from "@/lib/platforms/broadcaster";
import { subscribeKickEvents } from "@/lib/platforms/kick";
import { AccountError, findOrCreateUser, linkAccount } from "@/lib/users";

type OAuthState = { provider: Platform; state: string; verifier: string; intent: Intent; next: string; at: number };

function go(path: string, params: Record<string, string> = {}) {
  const url = new URL(path, SITE_URL);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = NextResponse.redirect(url);
  res.cookies.set("ck_oauth", "", { path: "/api/auth", maxAge: 0 });
  return res;
}

function readState(req: NextRequest): OAuthState | null {
  const raw = req.cookies.get("ck_oauth")?.value;
  const json = raw ? unsign(raw) : null;
  if (!json) return null;
  try {
    return JSON.parse(json) as OAuthState;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  await connection();
  const { provider } = await params;
  const query = req.nextUrl.searchParams;
  const saved = readState(req);

  if (
    !isPlatform(provider) ||
    !saved ||
    saved.provider !== provider ||
    saved.state !== query.get("state") ||
    Date.now() - saved.at > 10 * 60 * 1000
  ) {
    return go("/entrar", { erro: "estado_invalido" });
  }
  const { intent, next } = saved;
  if (query.get("error") || !query.get("code")) return go(next, { erro: "cancelado" });

  try {
    const tokens = await exchangeCode(provider, query.get("code")!, redirectUri(provider, SITE_URL), saved.verifier);
    const identity = await PROVIDERS[provider].identity(tokens.accessToken);

    if (intent === "login") {
      await createSession(await findOrCreateUser(provider, identity));
      return go(next);
    }

    const user = await getCurrentUser();
    if (!user) return go("/entrar", { erro: "precisa_entrar" });

    if (intent === "link") {
      await linkAccount(user.id, provider, identity);
      return go(next, { ok: "conectado" });
    }

    // intent === "broadcaster"
    if (user.role !== "admin") return go("/", { erro: "sem_permissao" });
    await saveBroadcasterConnection(provider, identity, tokens);
    if (provider === "kick") await subscribeKickEvents(tokens.accessToken);
    return go(next, { ok: "canal_conectado" });
  } catch (err) {
    if (err instanceof AccountError) return go(next, { erro: err.code });
    console.error(`[auth] ${provider}/${intent}:`, err);
    const detail = err instanceof OAuthError || err instanceof Error ? err.message : "";
    return go(next, { erro: "falha", detalhe: detail.slice(0, 200) });
  }
}
