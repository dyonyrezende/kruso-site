import type { Platform } from "@/lib/config";

type IconProps = { className?: string };

export function TwitchIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M4.3 2 3 5.4v13.8h4.7V22h2.6l2.8-2.8h3.8l5.1-5.1V2H4.3Zm15.9 11.2-2.9 2.9h-4.7l-2.5 2.5v-2.5H6.2V3.8h14v9.4Z" />
      <path d="M17.4 6.9h-1.8v5.1h1.8V6.9Zm-4.9 0h-1.8v5.1h1.8V6.9Z" />
    </svg>
  );
}

export function KickIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M3 3h6v4.5h2V5.25h2.25V3H21v6h-2.25v2.25H16.5v1.5h2.25V15H21v6h-7.75v-2.25H11V16.5H9V21H3V3Z" />
    </svg>
  );
}

export function YoutubeIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.7 15V9l5.8 3-5.8 3Z" />
    </svg>
  );
}

export function InstagramIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2.2">
      <rect x="3" y="3" width="18" height="18" rx="5.2" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.1" cy="6.9" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function PlatformIcon({ platform, className }: { platform: Platform } & IconProps) {
  if (platform === "twitch") return <TwitchIcon className={className} />;
  if (platform === "kick") return <KickIcon className={className} />;
  return <YoutubeIcon className={className} />;
}

export function Heart({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.4 2.9 4.5 6.6 4.5c2.1 0 3.6 1.2 4.4 2.5.8-1.3 2.3-2.5 4.4-2.5 3.7 0 5.7 3.9 4.2 7.2C19.5 16.4 12 21 12 21Z" />
    </svg>
  );
}

export function Lock({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 0 1 6 0v3H9Z" />
    </svg>
  );
}

export function Sparkle({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12 2c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7Zm7 12c.3 2.2 1.1 3 3 3.3-1.9.3-2.7 1.1-3 3.3-.3-2.2-1.1-3-3-3.3 1.9-.3 2.7-1.1 3-3.3Z" />
    </svg>
  );
}
