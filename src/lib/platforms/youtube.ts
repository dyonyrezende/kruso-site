// YouTube Data API v3 com o token da streamer: transmissão ativa e mensagens do chat ao vivo.
// O YouTube não informa quem está assistindo; a presença vem das mensagens no chat (e da extensão).

import { getBroadcasterToken, setBroadcasterError } from "./broadcaster";
import type { LiveInfo } from "./types";

const API = "https://www.googleapis.com/youtube/v3";

async function get(path: string, token: string) {
  const res = await fetch(API + path, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`YouTube ${path.split("?")[0]}: HTTP ${res.status} ${data.error?.message ?? ""}`.trim());
  return data;
}

/** Live ativa do canal conectado no painel (sem conexão: considerada offline). */
export async function getYoutubeLive(): Promise<LiveInfo & { connected: boolean }> {
  const conn = await getBroadcasterToken("youtube");
  if (!conn) return { isLive: false, connected: false };
  try {
    const data = await get("/liveBroadcasts?part=snippet&broadcastStatus=active&broadcastType=all&maxResults=5", conn.accessToken);
    const b = data.items?.[0];
    await setBroadcasterError("youtube", null);
    if (!b) return { isLive: false, connected: true };

    let viewerCount: number | null = null;
    try {
      const v = await get(`/videos?part=liveStreamingDetails&id=${encodeURIComponent(b.id)}`, conn.accessToken);
      const n = Number(v.items?.[0]?.liveStreamingDetails?.concurrentViewers);
      viewerCount = Number.isFinite(n) ? n : null;
    } catch {
      /* número de espectadores é opcional */
    }

    return {
      connected: true,
      isLive: true,
      title: b.snippet?.title ?? null,
      startedAt: b.snippet?.actualStartTime ? new Date(b.snippet.actualStartTime) : null,
      liveChatId: b.snippet?.liveChatId ?? null,
      // O ID da transmissão (liveBroadcast) é o próprio ID do vídeo da live.
      videoId: b.id ?? null,
      viewerCount,
    };
  } catch (err) {
    await setBroadcasterError("youtube", (err as Error).message);
    throw err;
  }
}

export type ChatPage = { authorChannelIds: string[]; nextPageToken: string | null; pollingIntervalMillis: number };

export async function getYoutubeChatPage(liveChatId: string, pageToken: string | null): Promise<ChatPage | null> {
  const conn = await getBroadcasterToken("youtube");
  if (!conn) return null;
  const qs = new URLSearchParams({ liveChatId, part: "authorDetails", maxResults: "2000" });
  if (pageToken) qs.set("pageToken", pageToken);
  const data = await get(`/liveChat/messages?${qs}`, conn.accessToken);
  return {
    authorChannelIds: (data.items ?? []).map((m: { authorDetails?: { channelId?: string } }) => m.authorDetails?.channelId).filter(Boolean),
    nextPageToken: data.nextPageToken ?? null,
    pollingIntervalMillis: Number(data.pollingIntervalMillis) || 10_000,
  };
}
