import Link from "next/link";
import { PLATFORMS, PLATFORM_INFO, STREAMER_NAME } from "@/lib/config";
import { Heart, PlatformIcon } from "./icons";

export function SiteFooter() {
  return (
    <footer className="border-t border-blush-200/10 bg-ink-950/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-display text-lg text-blush-100">
            Feito com <Heart className="inline size-4 -translate-y-px text-blush-400" /> pela comunidade da {STREAMER_NAME}
          </p>
          <div className="mt-3 flex gap-2">
            {PLATFORMS.map((p) => (
              <a
                key={p}
                href={PLATFORM_INFO[p].channelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="grid size-9 place-items-center rounded-full bg-ink-800 text-ink-300 transition hover:bg-ink-700 hover:text-blush-100"
                aria-label={`${STREAMER_NAME} na ${PLATFORM_INFO[p].name}`}
              >
                <PlatformIcon platform={p} className="size-4" />
              </a>
            ))}
          </div>
        </div>
        <nav aria-label="Rodapé" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-300">
          <Link href="/termos" className="hover:text-blush-100">Termos de uso</Link>
          <Link href="/privacidade" className="hover:text-blush-100">Privacidade</Link>
          <Link href="/extensao" className="hover:text-blush-100">Extensão</Link>
          <Link href="/extensao/privacidade" className="hover:text-blush-100">Privacidade da extensão</Link>
        </nav>
      </div>
    </footer>
  );
}
