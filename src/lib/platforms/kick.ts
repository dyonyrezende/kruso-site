// Kick Public API (docs.kick.com): status da live (token de app) e eventos de chat via webhook.
// A Kick não informa quem está assistindo; a presença vem das mensagens no chat (e da extensão).

import crypto from "node:crypto";
import { CHANNELS } from "@/lib/config";
import { NotConfiguredError, type LiveInfo } from "./types";

const API = "https://api.kick.com/public/v1";
const g = globalThis as unknown as {
  __ckKickApp?: { token: string; expiresAt: number };
  __ckKickKey?: { pem: string; fetchedAt: number };
};

async function appToken(): Promise<string> {
  const id = process.env.KICK_CLIENT_ID;
  const secret = process.env.KICK_CLIENT_SECRET;
  if (!id || !secret) throw new NotConfiguredError("Kick não configurada");
  if (g.__ckKickApp && g.__ckKickApp.expiresAt - Date.now() > 60_000) return g.__ckKickApp.token;

  const res = await fetch("https://id.kick.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) throw new Error(`token de app da Kick: HTTP ${res.status}`);
  g.__ckKickApp = { token: data.access_token, expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000 };
  return data.access_token;
}

export async function getKickLive(): Promise<LiveInfo> {
  const res = await fetch(`${API}/channels?slug=${encodeURIComponent(CHANNELS.kick)}`, {
    headers: { Authorization: `Bearer ${await appToken()}` },
    cache: "no-store",
  });
  if (res.status === 401) g.__ckKickApp = undefined;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Kick /channels: HTTP ${res.status}`);
  const c = data.data?.[0];
  if (!c?.stream?.is_live) return { isLive: false };
  return {
    isLive: true,
    title: c.stream_title ?? null,
    category: c.category?.name ?? null,
    viewerCount: c.stream.viewer_count ?? null,
    startedAt: c.stream.start_time ? new Date(c.stream.start_time) : null,
  };
}

/** Inscreve o app nos eventos de chat e de live do canal (token da streamer com events:subscribe). */
export async function subscribeKickEvents(userAccessToken: string) {
  const res = await fetch(`${API}/events/subscriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${userAccessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      method: "webhook",
      events: [
        { name: "chat.message.sent", version: 1 },
        { name: "livestream.status.updated", version: 1 },
      ],
    }),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Kick /events/subscriptions: HTTP ${res.status} ${data.message ?? ""}`.trim());
  const failed = (data.data ?? []).filter((s: { error?: string }) => s.error);
  if (failed.length) throw new Error(`Kick recusou: ${failed.map((s: { name: string; error: string }) => `${s.name} (${s.error})`).join(", ")}`);
}

async function kickPublicKey(force = false): Promise<string> {
  if (!force && g.__ckKickKey && Date.now() - g.__ckKickKey.fetchedAt < 60 * 60 * 1000) return g.__ckKickKey.pem;
  const res = await fetch(`${API}/public-key`, { cache: "no-store" });
  const text = await res.text();
  if (!res.ok) throw new Error(`Kick /public-key: HTTP ${res.status}`);
  let pem = text;
  try {
    pem = JSON.parse(text).data?.public_key ?? text;
  } catch {
    /* já veio como PEM */
  }
  g.__ckKickKey = { pem, fetchedAt: Date.now() };
  return pem;
}

/**
 * Confere a assinatura do webhook: RSA-SHA256 (PKCS#1 v1.5) sobre "messageId.timestamp.corpo",
 * com a chave pública da Kick.
 */
export async function verifyKickWebhook(headers: Headers, rawBody: string): Promise<boolean> {
  const id = headers.get("kick-event-message-id");
  const timestamp = headers.get("kick-event-message-timestamp");
  const signature = headers.get("kick-event-signature");
  if (!id || !timestamp || !signature) return false;

  // Recusa mensagens antigas (reenvio de uma mensagem capturada).
  const age = Math.abs(Date.now() - Date.parse(timestamp));
  if (!Number.isFinite(age) || age > 15 * 60 * 1000) return false;

  const payload = Buffer.from(`${id}.${timestamp}.${rawBody}`);
  const sig = Buffer.from(signature, "base64");
  for (const force of [false, true]) {
    // Se a Kick trocou a chave, busca de novo uma vez antes de recusar.
    const ok = crypto.verify("sha256", payload, await kickPublicKey(force), sig);
    if (ok) return true;
  }
  return false;
}
