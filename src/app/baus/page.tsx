import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LiveBalance } from "@/components/live-balance";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth/session";
import { BOOST_ICON } from "@/lib/chest-prizes";
import { getChests, getLastRubiniNick, toChestView } from "@/lib/chests";
import { ChestOpener } from "./chest-opener";

export const metadata: Metadata = { title: "Baús" };

export default function BausPage() {
  return (
    <>
      <PageHeader eyebrow="baús" title="Abra um baú 🎁">
        Troque Kruso Points por um baú e veja o que sai. As chances de cada prêmio aparecem no próprio baú.
      </PageHeader>
      <Suspense fallback={<Skeleton className="h-[32rem]" />}>
        <Chests />
      </Suspense>
      <div className="card mt-8 flex items-center gap-4 p-5">
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG (o next/image não otimiza SVG) */}
        <img src={BOOST_ICON} alt="" width={64} height={64} className="size-16 shrink-0" />
        <p className="text-ink-300">
          <b className="text-blush-100">Kruso Points Boost:</b> ative em <Link href="/conta#boosts" className="text-blush-300 underline">Minha conta</Link>{" "}
          quando quiser. Um boost de 1 hora dobra os Kruso Points da sua próxima hora de live assistida; um de 5 horas, das
          próximas 5 horas. As Rubini Coins são entregues pela streamer no char que você informar.
        </p>
      </div>
    </>
  );
}

async function Chests() {
  const [chests, user] = await Promise.all([getChests(), getCurrentUser()]);
  const lastNick = user ? await getLastRubiniNick(user.id) : "";
  if (!chests.length) return <EmptyState emoji="🎁">Os baús chegam em breve. Volte logo!</EmptyState>;

  return (
    <>
      <div className="card mb-6 flex flex-wrap items-center gap-4 p-5">
        {user ? (
          <>
            <span className="text-ink-300">Seu saldo:</span>
            <LiveBalance points={user.points} at={user.readAt} refreshPage className="text-2xl text-blush-50" />
            <Link href="/conta#boosts" className="btn btn-ghost ml-auto text-sm">
              Meus boosts
            </Link>
          </>
        ) : (
          <>
            <span className="text-ink-300">Entre para ver seu saldo e abrir baús.</span>
            <Link href="/entrar?next=/baus" className="btn btn-primary ml-auto">
              Entrar
            </Link>
          </>
        )}
      </div>
      <ChestOpener chests={chests.map(toChestView)} points={user ? user.points : null} lastNick={lastNick} />
    </>
  );
}
