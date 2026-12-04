import Link from "next/link";
import { Suspense } from "react";
import { HeroArt } from "@/components/hero-art";
import { Heart, People, PlatformIcon, Sparkle } from "@/components/icons";
import { LiveNow, LiveNowSkeleton } from "@/components/live-now";
import { SocialLinks } from "@/components/social-links";
import { Avatar, EmptyState, ItemIcon, Points, SectionTitle, Skeleton, formatHours, formatPoints } from "@/components/ui";
import { EXTENSION_STORE_URL, PLATFORMS, STREAMER_NAME } from "@/lib/config";
import { CHAT_PLATFORMS, PLATFORM_COUNT, platformList } from "@/lib/platform-text";
import { getLeaderboard, getMemberCount, getStoreItems } from "@/lib/queries";

export default function Home() {
  return (
    <div className="space-y-20">
      <Hero />

      <section aria-labelledby="como-funciona">
        <SectionTitle>
          <span id="como-funciona">Como funciona</span>
        </SectionTitle>
        <ol className="grid gap-4 md:grid-cols-3">
          {[
            {
              n: "1",
              title: "Conecte suas contas",
              text: `Entre com ${platformList("artigo", "ou")}. Vale conectar as ${PLATFORM_COUNT}!`,
            },
            {
              n: "2",
              title: "Assista onde preferir",
              text: `Cada minuto de live vira Kruso Points, não importa a plataforma. As horas das ${PLATFORM_COUNT} somam juntas.`,
            },
            {
              n: "3",
              title: "Troque na lojinha",
              text: "Use seus Kruso Points para resgatar recompensas especiais. A streamer recebe o pedido na hora.",
            },
          ].map((step) => (
            <li key={step.n} className="card relative overflow-hidden">
              <span className="absolute -right-3 -top-6 font-display text-8xl font-bold text-blush-400/10" aria-hidden="true">
                {step.n}
              </span>
              <h3 className="mb-2 text-xl font-semibold text-blush-100">{step.title}</h3>
              <p className="text-ink-300">{step.text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-ink-400">
          Na Twitch, conta quem está com o chat da live aberto. Já {platformList("em", "e", CHAT_PLATFORMS)}, conta quem
          conversa no chat. Com a{" "}
          <Link href="/extensao" className="text-blush-300 underline underline-offset-2">
            extensão Alerta de Live
          </Link>{" "}
          conectada, conta também quem assiste quietinho nas {PLATFORM_COUNT}.
        </p>
      </section>

      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="lojinha">
          <SectionTitle action={<Link href="/loja" className="btn btn-ghost text-sm">Ver tudo →</Link>}>
            <span id="lojinha">Na lojinha</span>
          </SectionTitle>
          <Suspense fallback={<div className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>}>
            <StorePreview />
          </Suspense>
        </section>

        <section aria-labelledby="ranking">
          <SectionTitle action={<Link href="/ranking" className="btn btn-ghost text-sm">Ranking →</Link>}>
            <span id="ranking">Quem mais assistiu</span>
          </SectionTitle>
          <Suspense fallback={<Skeleton className="h-64" />}>
            <TopViewers />
          </Suspense>
        </section>
      </div>

      <ExtensionPromo />
    </div>
  );
}

function Hero() {
  return (
    <section className="relative grid items-center gap-10 md:grid-cols-[1.25fr_1fr]">
      <div>
        <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="chip">
              <Sparkle className="size-3.5" /> comunidade da {STREAMER_NAME}
            </p>
            <Suspense fallback={<Skeleton className="h-[1.6rem] w-28 rounded-full" />}>
              <MemberCount />
            </Suspense>
          </div>
          <SocialLinks />
        </div>
        <h1 className="text-5xl font-semibold leading-[1.05] text-blush-50 sm:text-6xl">
          Assista, junte <span className="text-blush-300">Kruso Points</span> e troque por mimos{" "}
          <Heart className="inline size-10 -translate-y-1 text-blush-400" />
        </h1>
        <p className="mt-5 max-w-xl text-lg text-ink-300">
          Cada minuto que você passa nas lives da {STREAMER_NAME}, {platformList("em", "ou")}, vira Kruso Points para usar na
          lojinha.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/conta" className="btn btn-primary px-6 py-3 text-base">
            Conectar minhas contas
          </Link>
          <Link href="/loja" className="btn btn-soft px-6 py-3 text-base">
            Ver a lojinha
          </Link>
        </div>
        <div className="mt-6 flex items-center gap-3 text-ink-400">
          {PLATFORMS.map((p) => (
            <PlatformIcon key={p} platform={p} className="size-5" />
          ))}
          <span className="text-sm">as horas das {PLATFORM_COUNT} plataformas somam juntas</span>
        </div>
      </div>

      <HeroArt />

      <div className="md:col-span-2">
        <Suspense fallback={<LiveNowSkeleton />}>
          <LiveNow />
        </Suspense>
      </div>
    </section>
  );
}

async function MemberCount() {
  const count = await getMemberCount();
  if (!count) return null;
  return (
    <p className="chip">
      <People className="size-3.5" />
      <span>
        <span className="tabular-nums">{formatPoints(count)}</span> {count === 1 ? "membro" : "membros"}
      </span>
    </p>
  );
}

async function StorePreview() {
  const items = (await getStoreItems()).slice(0, 4);
  if (!items.length) return <EmptyState emoji="🎀">A lojinha está sendo arrumada. Volte logo!</EmptyState>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.id}>
          <Link href="/loja" className="card flex h-full items-center gap-4 p-4 transition hover:-translate-y-0.5">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-blush-500/15"><ItemIcon item={item} size={34} /></span>
            <span className="min-w-0">
              <span className="block truncate font-bold text-blush-50">{item.name}</span>
              <Points value={item.cost} className="text-sm text-blush-200" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function TopViewers() {
  const top = await getLeaderboard(5);
  if (!top.length) return <EmptyState emoji="🏆">O ranking começa na próxima live!</EmptyState>;
  return (
    <ol className="card space-y-1 p-3">
      {top.map((u, i) => (
        <li key={u.id} className="flex items-center gap-3 rounded-2xl px-3 py-2 odd:bg-ink-950/30">
          <span className="w-6 text-center font-display font-semibold text-blush-300">{["🥇", "🥈", "🥉"][i] ?? i + 1}</span>
          <Avatar src={u.avatarUrl} name={u.displayName} size={32} />
          <span className="min-w-0 flex-1 truncate font-semibold">{u.displayName}</span>
          <span className="text-sm tabular-nums text-ink-300">{formatHours(u.minutes)}</span>
        </li>
      ))}
    </ol>
  );
}

function ExtensionPromo() {
  return (
    <section className="card relative flex flex-col items-start gap-5 overflow-hidden p-8 md:flex-row md:items-center">
      <div className="absolute -right-10 -top-10 size-48 rounded-full bg-blush-400/15 blur-2xl" aria-hidden="true" />
      <span className="grid size-16 shrink-0 place-items-center rounded-3xl bg-blush-400/15 text-4xl">🔔</span>
      <div className="flex-1">
        <h2 className="text-2xl font-semibold text-blush-50">Alerta de Live, a extensão</h2>
        <p className="mt-1 max-w-2xl text-ink-300">
          Avisa e abre a live assim que ela começa. Conectada à sua conta, ela também soma Kruso Points pelos minutos em que
          a live está tocando no seu navegador, mesmo sem falar no chat. Grátis na Chrome Web Store, para Chrome e Edge.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <a href={EXTENSION_STORE_URL} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
          Adicionar ao Chrome
        </a>
        <Link href="/extensao" className="btn btn-soft">
          Saiba mais
        </Link>
      </div>
    </section>
  );
}
