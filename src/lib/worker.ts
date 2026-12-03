// Tarefas em segundo plano: o contador de pontos (a cada minuto) e a leitura do chat do YouTube.
// Roda dentro do servidor do Next (src/instrumentation.ts) ou separado com "npm run worker".

import { eq } from "drizzle-orm";
import { YOUTUBE_ENABLED } from "@/lib/config";
import { getDb, schema } from "@/lib/db";
import { runTick } from "@/lib/points/engine";
import { recordChatPresence } from "@/lib/points/presence";
import { getYoutubeChatPage } from "@/lib/platforms/youtube";

/** O YouTube cobra cota por leitura do chat: não lê mais que uma vez a cada 20 s. */
const YOUTUBE_MIN_POLL_MS = 20_000;

const g = globalThis as unknown as { __ckWorker?: boolean };

export function startWorker() {
  if (g.__ckWorker) return;
  g.__ckWorker = true;
  console.log("[pontos] contador iniciado");

  const tick = async () => {
    try {
      const result = await runTick();
      if (result.status === "ok") {
        const chat = result.twitchChatters === null ? "" : ` (${result.twitchChatters} no chat da Twitch)`;
        console.log(`[pontos] minuto contado: ${result.viewers} pessoa(s) assistindo${chat}`);
      }
    } catch (err) {
      console.error("[pontos] falha no minuto:", err);
    }
  };
  // Alinha com a virada do minuto (+2 s de folga).
  const delay = 60_000 - (Date.now() % 60_000) + 2_000;
  setTimeout(() => {
    tick();
    setInterval(tick, 60_000);
  }, delay);

  if (YOUTUBE_ENABLED) pollYoutube({ chatId: null, pageToken: null });
}

type ChatState = { chatId: string | null; pageToken: string | null };

async function pollYoutube(state: ChatState) {
  let next = 60_000;
  try {
    const db = await getDb();
    const [row] = await db.select().from(schema.liveStatus).where(eq(schema.liveStatus.platform, "youtube"));
    if (row?.isLive && row.liveChatId) {
      if (state.chatId !== row.liveChatId) state = { chatId: row.liveChatId, pageToken: null };
      const page = await getYoutubeChatPage(row.liveChatId, state.pageToken);
      if (page) {
        state.pageToken = page.nextPageToken;
        await recordChatPresence("youtube", page.authorChannelIds);
        next = Math.max(page.pollingIntervalMillis, YOUTUBE_MIN_POLL_MS);
      }
    } else {
      state = { chatId: null, pageToken: null };
    }
  } catch (err) {
    console.warn("[pontos] chat do YouTube:", (err as Error).message);
  }
  setTimeout(() => pollYoutube(state), next);
}
