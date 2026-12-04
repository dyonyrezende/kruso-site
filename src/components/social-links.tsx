import { DISCORD_URL, INSTAGRAM_URL, PLATFORMS, PLATFORM_INFO, STREAMER_NAME } from "@/lib/config";
import { DiscordIcon, InstagramIcon, PlatformIcon } from "./icons";

const ICON = "size-[1.15em] shrink-0";

const LINKS = [
  ...PLATFORMS.map((p) => {
    const { name, article, channelUrl } = PLATFORM_INFO[p];
    return { name, label: `${STREAMER_NAME} ${article === "a" ? "na" : "no"} ${name}`, href: channelUrl, icon: <PlatformIcon platform={p} className={ICON} /> };
  }),
  { name: "Instagram", label: `${STREAMER_NAME} no Instagram`, href: INSTAGRAM_URL, icon: <InstagramIcon className={ICON} /> },
  { name: "Discord", label: `Discord da comunidade da ${STREAMER_NAME}`, href: DISCORD_URL, icon: <DiscordIcon className={ICON} /> },
];

/** Links para os canais, o Instagram e o Discord da streamer. compact: só os ícones (rodapé). */
export function SocialLinks({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <ul className={`flex flex-wrap ${compact ? "gap-2" : "-mx-1.5 gap-x-1 sm:-mx-2 sm:gap-x-2"} ${className}`} aria-label={`Redes da ${STREAMER_NAME}`}>
      {LINKS.map(({ name, label, href, icon }) => (
        <li key={name}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={compact ? label : undefined}
            className={
              compact
                ? "grid size-9 place-items-center rounded-full bg-ink-800 text-sm text-ink-300 transition hover:bg-ink-700 hover:text-blush-100"
                : "btn btn-glow px-1.5 py-2 text-sm sm:px-2 sm:text-base"
            }
          >
            {icon}
            {!compact && name}
          </a>
        </li>
      ))}
    </ul>
  );
}
