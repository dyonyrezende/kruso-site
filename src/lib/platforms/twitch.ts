// Twitch Helix: status da live (token de app) e lista de quem está no chat (token da streamer/moderação).
// A lista de chatters inclui quem está com o chat conectado mesmo sem mandar mensagem.

import { CHANNELS } from "@/lib/config";
import { getBroadcasterToken, setBroadcasterError } from "./broadcaster";
import { NotConfiguredError, type LiveInfo } from "./types";

const HELIX = "https://api.twitch.tv/helix";
const g = globalThis as unknown as { __ckTwitchApp?: { token: string; expiresAt: number } };

function clientId() {
  const id = process.env.TWITCH_CLIENT_ID;
  if (!id || !process.env.TWITCH_CLIENT_SECRET) throw new NotConfiguredError("Twitch não configurada");
  return id;
}

async function appToken(): Promise<string> {
  if (g.__ckTwitchApp && g.__ckTwitchApp.expiresAt - Date.now() > 60_000) return g.__ckTwitchApp.token;
  const res = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: clientId(),
      client_secret: process.env.TWITCH_CLIENT_SECRET ?? "",
      grant_type: "client_credentials",
    }),
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`token de app da Twitch: HTTP ${res.status}`);
  g.__ckTwitchApp = { token: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}

async function helix(path: string, token: string) {
  const res = await fetch(HELIX + path, {
    headers: { "Client-Id": clientId(), Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (res.status === 401) g.__ckTwitchApp = undefined;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Twitch ${path.split("?")[0]}: HTTP ${res.status} ${data.message ?? ""}`.trim());
  return data;
}

export async function getTwitchLive(): Promise<LiveInfo> {
  const data = await helix(`/streams?user_login=${encodeURIComponent(CHANNELS.twitch)}`, await appToken());
  const s = data.data?.[0];
  if (!s) return { isLive: false };
  return {
    isLive: true,
    title: s.title,
    category: s.game_name || null,
    viewerCount: s.viewer_count ?? null,
    startedAt: s.started_at ? new Date(s.started_at) : null,
  };
}

/** IDs da Twitch de todo mundo conectado ao chat do canal. Sem a conexão do canal no painel, falha (ninguém contaria). */
export async function getTwitchChatterIds(): Promise<string[]> {
  const conn = await getBroadcasterToken("twitch");
  if (!conn) throw new Error("sem acesso ao chat. Conecte o canal no painel (/painel, Conectar canal)");

  const users = await helix(`/users?login=${encodeURIComponent(CHANNELS.twitch)}`, await appToken());
  const broadcasterId = users.data?.[0]?.id;
  if (!broadcasterId) throw new Error(`canal "${CHANNELS.twitch}" não encontrado (TWITCH_CHANNEL)`);

  const ids: string[] = [];
  let cursor = "";
  try {
    do {
      const qs = new URLSearchParams({ broadcaster_id: broadcasterId, moderator_id: conn.platformUserId, first: "1000" });
      if (cursor) qs.set("after", cursor);
      const page = await helix(`/chat/chatters?${qs}`, conn.accessToken);
      for (const c of page.data ?? []) ids.push(String(c.user_id));
      cursor = page.pagination?.cursor ?? "";
    } while (cursor);
    await setBroadcasterError("twitch", null);
  } catch (err) {
    // 403: a conta conectada não é a streamer nem moderadora do canal.
    await setBroadcasterError("twitch", (err as Error).message);
    throw err;
  }
  return ids;
}
