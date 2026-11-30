import type { ReactNode } from "react";
import { ERRORS, OKS } from "@/lib/messages";

const pointsFmt = new Intl.NumberFormat("pt-BR");

export function formatPoints(n: number) {
  return pointsFmt.format(n);
}

export function formatHours(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

/** Kruso Points (a moeda do site) com o ícone da moeda K animada: (K) 1.234 */
export function Points({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 font-display font-semibold tabular-nums ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG animado (o next/image não anima nem otimiza SVG) */}
      <img src="/assets/moeda-k.svg" alt="" width={32} height={32} className="size-[1.3em] shrink-0" />
      {formatPoints(value)}
      <span className="sr-only"> Kruso Points</span>
    </span>
  );
}

/** Foto de perfil vinda das plataformas (Twitch, Kick, YouTube), com a inicial como alternativa. */
export function Avatar({ src, name, size = 40, className = "" }: { src?: string | null; name: string; size?: number; className?: string }) {
  const style = { width: size, height: size };
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- fotos de vários domínios das plataformas
    return <img src={src} alt="" width={size} height={size} style={style} className={`shrink-0 rounded-full object-cover ${className}`} referrerPolicy="no-referrer" />;
  }
  return (
    <span
      aria-hidden="true"
      style={{ ...style, fontSize: size * 0.42 }}
      className={`grid shrink-0 place-items-center rounded-full bg-linear-to-br from-blush-400 to-blush-700 font-display font-semibold text-white ${className}`}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

/** Ícone de um item da lojinha: a imagem, se tiver, ou o emoji. */
export function ItemIcon({ item, size = 40 }: { item: { emoji: string; imageUrl: string | null; name: string }; size?: number }) {
  if (item.imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- imagem local ou de outro domínio, definida no painel
    return <img src={item.imageUrl} alt="" width={size} height={size} style={{ width: size, height: size }} className="object-contain" />;
  }
  return (
    <span aria-hidden="true" style={{ fontSize: size * 0.9, lineHeight: 1 }}>
      {item.emoji}
    </span>
  );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-8 max-w-2xl">
      {eyebrow && <p className="mb-2 text-sm font-extrabold uppercase tracking-[0.18em] text-blush-400">{eyebrow}</p>}
      <h1 className="text-4xl font-semibold text-blush-50 sm:text-5xl">{title}</h1>
      {children && <div className="mt-3 text-lg text-ink-300">{children}</div>}
    </header>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <h2 className="text-2xl font-semibold text-blush-50">{children}</h2>
      {action}
    </div>
  );
}

/** Aviso a partir de ?ok= ou ?erro= na URL. */
export function Flash({ ok, erro, detalhe }: { ok?: string; erro?: string; detalhe?: string }) {
  if (erro) {
    return (
      <div role="alert" className="mb-6 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-rose-100">
        {ERRORS[erro] ?? ERRORS.falha}
        {detalhe && <span className="mt-1 block text-sm text-rose-200/70">{detalhe}</span>}
      </div>
    );
  }
  if (ok && OKS[ok]) {
    return (
      <div role="status" className="mb-6 rounded-2xl border border-blush-300/30 bg-blush-400/10 px-4 py-3 text-blush-100">
        {OKS[ok]}
      </div>
    );
  }
  return null;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-3xl bg-ink-800/70 ${className}`} />;
}

export function EmptyState({ emoji = "🌸", children }: { emoji?: string; children: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-blush-200/15 px-6 py-10 text-center text-ink-300">
      <div className="mb-2 text-3xl">{emoji}</div>
      {children}
    </div>
  );
}

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function param(sp: Record<string, string | string[] | undefined>, key: string): string | undefined {
  const v = sp[key];
  return Array.isArray(v) ? v[0] : v;
}
