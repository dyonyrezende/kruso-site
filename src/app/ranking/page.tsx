import type { Metadata } from "next";
import { Suspense } from "react";
import { Avatar, EmptyState, PageHeader, Skeleton, formatHours } from "@/components/ui";
import { platformList } from "@/lib/platform-text";
import { getLeaderboard } from "@/lib/queries";

export const metadata: Metadata = { title: "Ranking" };

export default function RankingPage() {
  return (
    <>
      <PageHeader eyebrow="ranking" title="Quem mais assistiu 🏆">
        Soma das horas assistidas {platformList("em", "e")}, desde o começo.
      </PageHeader>
      <Suspense fallback={<Skeleton className="h-[480px]" />}>
        <Leaderboard />
      </Suspense>
    </>
  );
}

async function Leaderboard() {
  const rows = await getLeaderboard(50);
  if (!rows.length) return <EmptyState emoji="🏆">O ranking começa na próxima live. Conecte suas contas para aparecer aqui!</EmptyState>;

  const [first, second, third, ...rest] = rows;
  const podium = [second, first, third].filter(Boolean);

  return (
    <div className="space-y-8">
      <ol className="grid grid-cols-3 items-end gap-3 sm:gap-5" aria-label="Pódio">
        {podium.map((u) => {
          const place = rows.indexOf(u) + 1;
          const tall = place === 1;
          return (
            <li key={u.id} className={`card flex flex-col items-center gap-2 p-4 text-center ${tall ? "pb-8 pt-6" : ""}`}>
              <span className="text-3xl">{["🥇", "🥈", "🥉"][place - 1]}</span>
              <Avatar src={u.avatarUrl} name={u.displayName} size={tall ? 80 : 60} className="ring-4 ring-blush-300/30" />
              <span className="w-full truncate font-bold">{u.displayName}</span>
              <span className="chip">{formatHours(u.minutes)}</span>
            </li>
          );
        })}
      </ol>

      {rest.length > 0 && (
        <ol start={4} className="card divide-y divide-blush-200/10 p-2">
          {rest.map((u, i) => (
            <li key={u.id} className="flex items-center gap-3 px-3 py-3">
              <span className="w-8 text-center font-display font-semibold text-ink-400">{i + 4}</span>
              <Avatar src={u.avatarUrl} name={u.displayName} size={36} />
              <span className="min-w-0 flex-1 truncate font-semibold">{u.displayName}</span>
              <span className="tabular-nums text-ink-300">{formatHours(u.minutes)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
