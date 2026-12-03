import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { EXTENSION_STORE_URL, STREAMER_NAME } from "@/lib/config";
import { CHAT_PLATFORMS, platformList } from "@/lib/platform-text";

export const metadata: Metadata = {
  title: "Extensão Alerta de Live",
  description: `Extensão para Chrome e Edge que avisa e abre a live da ${STREAMER_NAME} assim que ela começa e soma Kruso Points enquanto a live toca.`,
};

const FEATURES = [
  { emoji: "🔔", title: "Aviso na hora", text: "Notificação com o título e o jogo assim que a live começa." },
  { emoji: "🪄", title: "Abre sozinha", text: "A live abre numa aba (ou a aba que já estava aberta vem para a frente)." },
  { emoji: "🔴", title: "Selo LIVE", text: "O ícone mostra quando a live está no ar. Um clique e você está lá." },
  { emoji: "🔄", title: "Sem travar", text: "Se quiser, a aba da live recarrega de tempos em tempos." },
];

export default function ExtensaoPage() {
  return (
    <div className="space-y-12">
      <section className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
        <PageHeader eyebrow="extensão para chrome e edge" title="Alerta de Live 🔔">
          Nunca mais perca a live da {STREAMER_NAME}. A extensão avisa e abre a live assim que ela começa.
          <div className="mt-6 flex flex-wrap gap-3">
            {EXTENSION_STORE_URL ? (
              <a href={EXTENSION_STORE_URL} target="_blank" rel="noopener noreferrer" className="btn btn-primary px-6 py-3 text-base">
                Adicionar ao Chrome
              </a>
            ) : (
              <span className="btn btn-soft cursor-default px-6 py-3 text-base">Em breve na Chrome Web Store</span>
            )}
            <Link href="/extensao/privacidade" className="btn btn-ghost px-6 py-3 text-base">
              Política de privacidade
            </Link>
          </div>
        </PageHeader>
        <div className="relative mx-auto hidden md:block">
          <div className="absolute inset-0 -z-10 rounded-full bg-blush-500/35 blur-3xl" aria-hidden="true" />
          <div className="relative animate-float">
            <Image src="/camila.jpg" alt="" width={160} height={160} className="rounded-[2.5rem] shadow-[0_30px_80px_-20px_rgb(219_26_120/.85)]" />
            <span className="absolute -bottom-2 -right-3 rounded-lg bg-blush-500 px-2 py-0.5 font-display text-sm font-bold text-white shadow-lg">LIVE</span>
          </div>
        </div>
      </section>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f) => (
          <li key={f.title} className="card">
            <span className="text-3xl">{f.emoji}</span>
            <h2 className="mt-3 text-lg font-semibold text-blush-100">{f.title}</h2>
            <p className="mt-1 text-sm text-ink-300">{f.text}</p>
          </li>
        ))}
      </ul>

      <section className="card p-8">
        <p className="chip mb-3">versão 1.6 • opcional</p>
        <h2 className="flex items-center gap-2 text-2xl font-semibold text-blush-50">
          {/* eslint-disable-next-line @next/next/no-img-element -- SVG animado (o next/image não anima nem otimiza SVG) */}
          <img src="/assets/moeda-k.svg" alt="" width={32} height={32} className="size-9 shrink-0" />
          Kruso Points de quem assiste quietinho
        </h2>
        <p className="mt-2 max-w-3xl text-ink-300">
          Sem a extensão, {platformList("em", "e", CHAT_PLATFORMS)} só conta quem conversa no chat. Com a extensão conectada à sua conta do site, cada minuto em
          que a live estiver tocando no seu navegador vale Kruso Points, mesmo sem falar no chat.
        </p>
        <ol className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            <>Na extensão, abra as configurações (engrenagem) e clique em <b className="text-blush-100">Conectar ao site</b>.</>,
            <>Entre no site com sua conta e clique em <b className="text-blush-100">Autorizar</b>.</>,
            <>Dê play na live, {platformList("em", "ou")}. O ícone da extensão mostra quando está contando.</>,
          ].map((step, i) => (
            <li key={i} className="flex gap-3 rounded-2xl bg-ink-950/40 p-4 text-sm text-ink-300">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-blush-500 font-display font-bold text-white">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 max-w-3xl text-sm text-ink-400">
          Conta só com o vídeo da live tocando: pausado não conta. Som desligado e aba em segundo plano contam. Cada minuto
          vale uma vez, mesmo assistindo em duas plataformas. Dá para desconectar quando quiser, na extensão ou em{" "}
          <Link href="/conta" className="text-blush-300 underline">Minha conta</Link>.
        </p>
      </section>
    </div>
  );
}
