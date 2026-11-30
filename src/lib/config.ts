// Configuração central do site. Tudo que muda entre ambientes vem de variáveis de ambiente
// (veja .env.example).

export const PLATFORMS = ["twitch", "kick", "youtube"] as const;
export type Platform = (typeof PLATFORMS)[number];

export function isPlatform(value: unknown): value is Platform {
  return typeof value === "string" && (PLATFORMS as readonly string[]).includes(value);
}

export const SITE_URL = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Canais da streamer em cada plataforma. */
export const CHANNELS = {
  twitch: (process.env.TWITCH_CHANNEL ?? "camilakruso").toLowerCase(),
  kick: (process.env.KICK_CHANNEL ?? "camilakruso").toLowerCase(),
  youtubeUrl: process.env.YOUTUBE_CHANNEL_URL ?? "https://www.youtube.com/@camilakruso",
};

export const STREAMER_NAME = process.env.STREAMER_NAME ?? "camilakruso";

export const PLATFORM_INFO: Record<Platform, { name: string; channelUrl: string; accent: string }> = {
  twitch: { name: "Twitch", channelUrl: `https://www.twitch.tv/${CHANNELS.twitch}`, accent: "#a970ff" },
  kick: { name: "Kick", channelUrl: `https://kick.com/${CHANNELS.kick}`, accent: "#53fc18" },
  youtube: { name: "YouTube", channelUrl: CHANNELS.youtubeUrl, accent: "#ff3b3b" },
};

/**
 * Contas que viram administradoras (painel da streamer) ao entrar.
 * Formato: "plataforma:usuario" ou "plataforma:id", separados por vírgula.
 */
export const ADMIN_ACCOUNTS = (process.env.ADMIN_ACCOUNTS ?? `twitch:${CHANNELS.twitch},kick:${CHANNELS.kick}`)
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

/** Ferramentas de teste (login sem OAuth, simular live). Nunca ficam ligadas em produção. */
export const DEV_TOOLS = process.env.NODE_ENV !== "production" && process.env.DEV_TOOLS !== "false";

/** Link da extensão na Chrome Web Store (preencher depois de publicada). */
export const EXTENSION_STORE_URL = process.env.NEXT_PUBLIC_EXTENSION_URL ?? "";

/** IDs da extensão autorizados a receber o token de conexão (separados por vírgula). */
export const EXTENSION_IDS = (process.env.EXTENSION_IDS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export const CONTACT_EMAIL = process.env.CONTACT_EMAIL ?? "dyonyrezendep@gmail.com";
