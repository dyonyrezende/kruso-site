// Configuração central do site. Tudo que muda entre ambientes vem de variáveis de ambiente
// (veja .env.example).

/** Todas as plataformas que o código conhece. */
export const ALL_PLATFORMS = ["twitch", "kick", "youtube"] as const;
export type Platform = (typeof ALL_PLATFORMS)[number];

/**
 * Plataformas em uso (login, contagem, painel, textos e políticas acompanham). O YouTube está desligado por enquanto.
 * Para ligar, acrescente "youtube" aqui e configure as chaves do Google (GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET).
 * A extensão já está pronta para ele desde a 1.7.0: ela só confere as plataformas que o /api/live informa.
 */
export const PLATFORMS: readonly Platform[] = ["twitch", "kick"];
export const YOUTUBE_ENABLED = PLATFORMS.includes("youtube");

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

/** Página de doações da streamer (botão de apoio no menu). */
export const SUPPORT_URL = "https://livepix.gg/camilakruso";

export const INSTAGRAM_URL = "https://www.instagram.com/camilakruso/";

/** Servidor da comunidade no Discord. */
export const DISCORD_URL = "https://discord.gg/PSPGwEHUXs";

/** article: o gênero do nome, para os textos (a Twitch, o YouTube). */
export const PLATFORM_INFO: Record<Platform, { name: string; article: "a" | "o"; channelUrl: string; accent: string }> = {
  twitch: { name: "Twitch", article: "a", channelUrl: `https://www.twitch.tv/${CHANNELS.twitch}`, accent: "#a970ff" },
  kick: { name: "Kick", article: "a", channelUrl: `https://kick.com/${CHANNELS.kick}`, accent: "#53fc18" },
  youtube: { name: "YouTube", article: "o", channelUrl: CHANNELS.youtubeUrl, accent: "#ff3b3b" },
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

/** ID da extensão "Alerta de Live" publicada na Chrome Web Store. */
export const EXTENSION_STORE_ID = "abcplconfdgfgailgfonoikdbglpihcf";

/** Link da extensão na Chrome Web Store (NEXT_PUBLIC_EXTENSION_URL troca, se um dia mudar). */
export const EXTENSION_STORE_URL =
  process.env.NEXT_PUBLIC_EXTENSION_URL ||
  `https://chromewebstore.google.com/detail/alerta-de-live-%E2%80%94-camilakr/${EXTENSION_STORE_ID}`;

/** IDs extras em EXTENSION_IDS (separados por vírgula), como o da instalação manual da extensão. */
const EXTRA_EXTENSION_IDS = (process.env.EXTENSION_IDS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

/** IDs da extensão autorizados a receber o token de conexão: o da loja sempre, mais os de EXTENSION_IDS. */
export const EXTENSION_IDS = [...new Set([EXTENSION_STORE_ID, ...EXTRA_EXTENSION_IDS])];

/** Em desenvolvimento, sem EXTENSION_IDS, aceita qualquer ID (a extensão carregada sem compactação muda de ID). */
export const ACCEPT_ANY_EXTENSION_ID = DEV_TOOLS && EXTRA_EXTENSION_IDS.length === 0;

export const CONTACT_EMAIL = process.env.CONTACT_EMAIL ?? "dyonyrezendep@gmail.com";
