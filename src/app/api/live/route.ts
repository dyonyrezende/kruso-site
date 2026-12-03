// Status público da live nas plataformas em uso. Usado pela extensão para saber o que conferir:
// a Twitch e a Kick pelo canal, o YouTube (se estiver ligado) pelo ID do vídeo da live (videoId).
import { connection } from "next/server";
import { PLATFORMS, PLATFORM_INFO } from "@/lib/config";
import { getLiveStatuses } from "@/lib/queries";

export async function GET() {
  await connection();
  const status = await getLiveStatuses();
  return Response.json(
    Object.fromEntries(
      PLATFORMS.map((p) => {
        const s = status[p];
        const live = Boolean(s?.isLive);
        const videoId = live && p === "youtube" ? (s?.videoId ?? null) : null;
        return [
          p,
          {
            live,
            title: s?.title ?? null,
            category: s?.category ?? null,
            viewers: s?.viewerCount ?? null,
            startedAt: s?.startedAt ?? null,
            url: videoId ? `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}` : PLATFORM_INFO[p].channelUrl,
            videoId,
          },
        ];
      }),
    ),
    { headers: { "Cache-Control": "public, max-age=30" } },
  );
}
