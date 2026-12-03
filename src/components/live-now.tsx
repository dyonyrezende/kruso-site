import { PLATFORMS, PLATFORM_INFO } from "@/lib/config";
import { getLiveStatuses } from "@/lib/queries";
import { PlatformIcon } from "./icons";
import { Skeleton } from "./ui";

const numberFmt = new Intl.NumberFormat("pt-BR");
const COLS = PLATFORMS.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2";

export async function LiveNow() {
  const status = await getLiveStatuses();
  return (
    <ul className={`grid gap-3 ${COLS}`}>
      {PLATFORMS.map((p) => {
        const s = status[p];
        const live = Boolean(s?.isLive);
        return (
          <li key={p}>
            <a
              href={PLATFORM_INFO[p].channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`group flex h-full flex-col gap-2 rounded-3xl border p-4 transition hover:-translate-y-0.5 ${
                live
                  ? "border-blush-500/70 bg-blush-500/15 shadow-[0_0_0_1px_rgb(219_26_120/.25),0_16px_40px_-20px_rgb(219_26_120/.8)]"
                  : "border-blush-500/20 bg-ink-850/80 hover:border-blush-500/45"
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-full bg-ink-950/60" style={{ color: PLATFORM_INFO[p].accent }}>
                  <PlatformIcon platform={p} className="size-4" />
                </span>
                <span className="font-bold text-blush-50">{PLATFORM_INFO[p].name}</span>
                {live ? (
                  <span className="chip ml-auto bg-blush-500 text-white">
                    <span className="size-1.5 animate-blink rounded-full bg-white" /> ao vivo
                  </span>
                ) : (
                  <span className="chip ml-auto bg-ink-700 text-ink-300">offline</span>
                )}
              </span>
              {live ? (
                <>
                  <span className="line-clamp-2 text-sm font-semibold text-blush-100">{s?.title || "Live rolando agora!"}</span>
                  <span className="text-xs text-ink-300">
                    {[s?.category, s?.viewerCount != null ? `${numberFmt.format(s.viewerCount)} assistindo` : null].filter(Boolean).join(" • ")}
                  </span>
                </>
              ) : (
                <span className="text-sm text-ink-400">Volte na próxima live 💤</span>
              )}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export function LiveNowSkeleton() {
  return (
    <div className={`grid gap-3 ${COLS}`}>
      {PLATFORMS.map((p) => (
        <Skeleton key={p} className="h-24" />
      ))}
    </div>
  );
}
