// Início do login/conexão: /api/auth/twitch?intent=login&next=/conta
import crypto from "node:crypto";
import { NextResponse, connection, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/session";
import { PROVIDERS, isConfigured, redirectUri, type Intent } from "@/lib/auth/providers";
import { SITE_URL, isPlatform } from "@/lib/config";
import { randomToken, sign } from "@/lib/crypto";

const OAUTH_COOKIE = "ck_oauth";

function withParam(path: string, key: string, value: string) {
  const url = new URL(path, SITE_URL);
  url.searchParams.set(key, value);
  return url;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  await connection();
  const { provider } = await params;
  if (!isPlatform(provider)) return NextResponse.redirect(new URL("/entrar", SITE_URL));

  const query = req.nextUrl.searchParams;
  const raw = query.get("intent");
  const intent: Intent = raw === "link" || raw === "broadcaster" ? raw : "login";
  const next = safeNext(query.get("next"), intent === "broadcaster" ? "/painel" : "/conta");

  if (!isConfigured(provider)) return NextResponse.redirect(withParam(next, "erro", "nao_configurado"));

  const p = PROVIDERS[provider];
  const state = randomToken(16);
  const verifier = randomToken(48);
  const url = new URL(p.authorizeUrl);
  url.searchParams.set("client_id", process.env[p.clientIdEnv] ?? "");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", redirectUri(provider, SITE_URL));
  url.searchParams.set("scope", p.scopes(intent));
  url.searchParams.set("state", state);
  for (const [k, v] of Object.entries(p.extraParams(intent))) url.searchParams.set(k, v);
  if (p.pkce) {
    url.searchParams.set("code_challenge", crypto.createHash("sha256").update(verifier).digest("base64url"));
    url.searchParams.set("code_challenge_method", "S256");
  }

  const res = NextResponse.redirect(url);
  res.cookies.set(OAUTH_COOKIE, sign(JSON.stringify({ provider, state, verifier, intent, next, at: Date.now() })), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth",
    maxAge: 10 * 60,
  });
  return res;
}
