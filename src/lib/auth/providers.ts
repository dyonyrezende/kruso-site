// Login com Twitch, Kick e YouTube (Google) via OAuth 2.0.
//
// Três usos ("intents"):
//  - login:       entrar no site (cria a conta na primeira vez);
//  - link:        conectar mais uma plataforma à conta logada;
//  - broadcaster: a streamer conecta o canal dela no painel, para o site ler o chat e o status da live.

import type { Platform } from "@/lib/config";

export type Intent = "login" | "link" | "broadcaster";

export type Identity = {
  platformUserId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
};

export type TokenSet = {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: Date | null;
  scopes: string;
};

export class OAuthError extends Error {}

type Provider = {
  authorizeUrl: string;
  tokenUrl: string;
  clientIdEnv: string;
  clientSecretEnv: string;
  pkce: boolean;
  scopes: (intent: Intent) => string;
  extraParams: (intent: Intent) => Record<string, string>;
  identity: (accessToken: string) => Promise<Identity>;
};

async function getJson(url: string, headers: Record<string, string>) {
  const res = await fetch(url, { headers, cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new OAuthError(`${new URL(url).host} respondeu HTTP ${res.status}`);
  return data;
}

export const PROVIDERS: Record<Platform, Provider> = {
  twitch: {
    authorizeUrl: "https://id.twitch.tv/oauth2/authorize",
    tokenUrl: "https://id.twitch.tv/oauth2/token",
    clientIdEnv: "TWITCH_CLIENT_ID",
    clientSecretEnv: "TWITCH_CLIENT_SECRET",
    pkce: false,
    // Viewers: só identidade. Streamer/moderação: ler a lista de quem está no chat.
    scopes: (intent) => (intent === "broadcaster" ? "moderator:read:chatters" : ""),
    extraParams: (intent): Record<string, string> => (intent === "broadcaster" ? { force_verify: "true" } : {}),
    async identity(token) {
      const data = await getJson("https://api.twitch.tv/helix/users", {
        Authorization: `Bearer ${token}`,
        "Client-Id": process.env.TWITCH_CLIENT_ID ?? "",
      });
      const u = data.data?.[0];
      if (!u) throw new OAuthError("A Twitch não devolveu o usuário.");
      return { platformUserId: u.id, username: u.login, displayName: u.display_name || u.login, avatarUrl: u.profile_image_url || null };
    },
  },
  kick: {
    authorizeUrl: "https://id.kick.com/oauth/authorize",
    tokenUrl: "https://id.kick.com/oauth/token",
    clientIdEnv: "KICK_CLIENT_ID",
    clientSecretEnv: "KICK_CLIENT_SECRET",
    pkce: true,
    scopes: (intent) => (intent === "broadcaster" ? "user:read channel:read events:subscribe" : "user:read"),
    extraParams: () => ({}),
    async identity(token) {
      const data = await getJson("https://api.kick.com/public/v1/users", { Authorization: `Bearer ${token}` });
      const u = data.data?.[0];
      if (!u) throw new OAuthError("A Kick não devolveu o usuário.");
      return { platformUserId: String(u.user_id), username: String(u.name).toLowerCase(), displayName: u.name, avatarUrl: u.profile_picture || null };
    },
  },
  youtube: {
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    clientIdEnv: "GOOGLE_CLIENT_ID",
    clientSecretEnv: "GOOGLE_CLIENT_SECRET",
    pkce: true,
    // Só leitura: descobrir o canal do YouTube da pessoa (e, para a streamer, ler o chat da live).
    scopes: () => "https://www.googleapis.com/auth/youtube.readonly",
    extraParams: (intent): Record<string, string> =>
      intent === "broadcaster"
        ? { access_type: "offline", prompt: "consent", include_granted_scopes: "true" }
        : { prompt: "select_account" },
    async identity(token) {
      const data = await getJson("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", {
        Authorization: `Bearer ${token}`,
      });
      const c = data.items?.[0];
      if (!c) throw new OAuthError("Essa conta Google não tem um canal no YouTube. Crie um canal (é grátis) e tente de novo.");
      const handle = typeof c.snippet?.customUrl === "string" ? c.snippet.customUrl.replace(/^@/, "") : c.id;
      return {
        platformUserId: c.id,
        username: handle.toLowerCase(),
        displayName: c.snippet?.title || handle,
        avatarUrl: c.snippet?.thumbnails?.default?.url || null,
      };
    },
  },
};

export function isConfigured(platform: Platform): boolean {
  const p = PROVIDERS[platform];
  return Boolean(process.env[p.clientIdEnv] && process.env[p.clientSecretEnv]);
}

export function redirectUri(platform: Platform, siteUrl: string): string {
  return `${siteUrl}/api/auth/${platform}/callback`;
}

export async function exchangeCode(platform: Platform, code: string, redirect: string, verifier: string): Promise<TokenSet> {
  const p = PROVIDERS[platform];
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirect,
    client_id: process.env[p.clientIdEnv] ?? "",
    client_secret: process.env[p.clientSecretEnv] ?? "",
  });
  if (p.pkce) body.set("code_verifier", verifier);
  return requestToken(platform, body);
}

export async function refreshToken(platform: Platform, refresh: string): Promise<TokenSet> {
  const p = PROVIDERS[platform];
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refresh,
    client_id: process.env[p.clientIdEnv] ?? "",
    client_secret: process.env[p.clientSecretEnv] ?? "",
  });
  const tokens = await requestToken(platform, body);
  // O Google não devolve um refresh token novo: mantém o anterior.
  return { ...tokens, refreshToken: tokens.refreshToken ?? refresh };
}

async function requestToken(platform: Platform, body: URLSearchParams): Promise<TokenSet> {
  const res = await fetch(PROVIDERS[platform].tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new OAuthError(`Não foi possível obter o token (${platform}, HTTP ${res.status}).`);
  }
  const scope = Array.isArray(data.scope) ? data.scope.join(" ") : String(data.scope ?? "");
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? null,
    expiresAt: data.expires_in ? new Date(Date.now() + Number(data.expires_in) * 1000) : null,
    scopes: scope,
  };
}
