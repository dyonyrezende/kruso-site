import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ConnectNotice } from "@/components/connect-notice";
import { PlatformIcon } from "@/components/icons";
import { LiveBalance } from "@/components/live-balance";
import { Avatar, EmptyState, Flash, Points, SectionTitle, Skeleton, formatHours, param } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { BOOST_ICON, prizeTitle } from "@/lib/chest-prizes";
import { getLastRubiniNick, getUserBoosts } from "@/lib/chests";
import { PLATFORMS, PLATFORM_INFO } from "@/lib/config";
import { PLATFORM_COUNT } from "@/lib/platform-text";
import { getUserOverview } from "@/lib/queries";
import { activateBoostAction, deleteAccountAction, logoutAction, revokeExtensionAction, rubiniNickAction, unlinkAction } from "./actions";

export const metadata: Metadata = { title: "Minha conta" };

const dateFmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

const STATUS_LABEL = {
  pending: { text: "aguardando", cls: "bg-amber-300/15 text-amber-200" },
  delivered: { text: "entregue", cls: "bg-emerald-300/15 text-emerald-200" },
  refunded: { text: "devolvido", cls: "bg-ink-700 text-ink-300" },
} as const;

export default function ContaPage({ searchParams }: PageProps<"/conta">) {
  return (
    <Suspense fallback={<div className="space-y-6"><Skeleton className="h-40" /><Skeleton className="h-64" /></div>}>
      <Account searchParams={searchParams} />
    </Suspense>
  );
}

async function Account({ searchParams }: { searchParams: PageProps<"/conta">["searchParams"] }) {
  const user = await requireUser("/conta");
  const sp = await searchParams;
  const [data, boosts, lastNick] = await Promise.all([getUserOverview(user.id), getUserBoosts(user.id), getLastRubiniNick(user.id)]);
  const totalMinutes = data.totalMinutes;
  const missing = PLATFORMS.filter((p) => !data.accounts.some((a) => a.platform === p));
  const linked = new Map(data.accounts.filter((a) => PLATFORMS.includes(a.platform)).map((a) => [a.platform, a]));

  return (
    <div className="space-y-10">
      <Flash ok={param(sp, "ok")} erro={param(sp, "erro")} detalhe={param(sp, "detalhe")} />

      <section className="card flex flex-col gap-6 p-7 sm:flex-row sm:items-center">
        <Avatar src={user.avatarUrl} name={user.displayName} size={88} className="ring-4 ring-blush-300/30" />
        <div className="flex-1">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-blush-400">minha conta</p>
          <h1 className="text-3xl font-semibold sm:text-4xl">{user.displayName}</h1>
          <p className="mt-1 text-ink-300">{formatHours(totalMinutes)} de live assistidas no total</p>
        </div>
        <div className="rounded-3xl bg-blush-400/10 px-6 py-4 text-center">
          <p className="text-sm font-bold text-blush-200">seus Kruso Points</p>
          <LiveBalance points={user.points} at={user.readAt} refreshPage className="text-4xl text-blush-50" />
          <Link href="/loja" className="mt-2 block text-sm font-bold text-blush-300 underline-offset-2 hover:underline">
            Ir para a lojinha →
          </Link>
        </div>
      </section>

      <section aria-labelledby="boosts-titulo" id="boosts" className="scroll-mt-28">
        <SectionTitle
          action={
            <Link href="/baus" className="btn btn-ghost text-sm">
              Abrir baús
            </Link>
          }
        >
          <span id="boosts-titulo">Kruso Points Boost</span>
        </SectionTitle>
        <p className="-mt-2 mb-4 text-ink-300">
          Ative quando quiser. Com um boost ativo, cada minuto de live assistida vale Kruso Points em dobro, e o tempo do boost
          só corre enquanto você assiste.
        </p>
        {boosts.active && (
          <div className="card mb-4 flex flex-wrap items-center gap-4 border-blush-400/60 p-5">
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG (o next/image não otimiza SVG) */}
            <img src={BOOST_ICON} alt="" width={56} height={56} className="size-14 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-blush-50">Boost ativo: Kruso Points em dobro</p>
              <p className="text-sm text-ink-300">
                Faltam {formatHours(boosts.active.minutesLeft)} de live assistida, de {formatHours(boosts.active.minutes)}.
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-800" aria-hidden="true">
                <span
                  className="block h-full rounded-full bg-blush-400"
                  style={{ width: `${Math.round((boosts.active.minutesLeft / boosts.active.minutes) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}
        {boosts.available.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {boosts.available.map((b) => (
              <li key={b.id} className="card flex items-center gap-3 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element -- SVG (o next/image não otimiza SVG) */}
                <img src={BOOST_ICON} alt="" width={44} height={44} className="size-11 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{prizeTitle("boost", Math.round(b.minutes / 60))}</p>
                  <p className="text-xs text-ink-400">ganho em {dateFmt.format(b.createdAt)}</p>
                </div>
                <form action={activateBoostAction}>
                  <input type="hidden" name="id" value={b.id} />
                  <button className="btn btn-primary px-4 py-2 text-sm" disabled={Boolean(boosts.active)}>
                    Ativar
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          !boosts.active && (
            <EmptyState emoji="⚡">
              Você ainda não tem boosts. <Link href="/baus" className="text-blush-300 underline">Abra um baú</Link> para ganhar.
            </EmptyState>
          )
        )}
        {boosts.active && boosts.available.length > 0 && (
          <p className="mt-2 text-sm text-ink-400">Dá para ativar o próximo quando o boost atual acabar.</p>
        )}
        {boosts.usedCount > 0 && (
          <p className="mt-2 text-sm text-ink-400">
            {boosts.usedCount} {boosts.usedCount === 1 ? "boost já usado" : "boosts já usados"}.
          </p>
        )}
      </section>

      <section aria-labelledby="contas">
        <SectionTitle>
          <span id="contas">Contas conectadas</span>
        </SectionTitle>
        <p className="-mt-2 mb-4 text-ink-300">Conecte as {PLATFORM_COUNT} plataformas para somar as horas.</p>
        <ul className={`grid gap-4 ${PLATFORMS.length > 2 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          {PLATFORMS.map((p) => {
            const acc = linked.get(p);
            return (
              <li key={p} className={`card flex flex-col gap-4 ${acc ? "" : "border-dashed"}`}>
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-2xl bg-ink-950/60" style={{ color: PLATFORM_INFO[p].accent }}>
                    <PlatformIcon platform={p} className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold">{PLATFORM_INFO[p].name}</p>
                    <p className="truncate text-sm text-ink-300">{acc ? acc.displayName : "não conectada"}</p>
                  </div>
                  <span className="ml-auto text-sm font-bold tabular-nums text-blush-200">{formatHours(data.minutes[p])}</span>
                </div>
                {acc ? (
                  <form action={unlinkAction} className="mt-auto">
                    <input type="hidden" name="platform" value={p} />
                    <button className="btn btn-ghost w-full text-sm" disabled={linked.size <= 1}>
                      Desconectar
                    </button>
                  </form>
                ) : (
                  <a href={`/api/auth/${p}?intent=link&next=/conta`} className="btn btn-primary mt-auto">
                    Conectar {PLATFORM_INFO[p].name}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
        {missing.length > 0 && <ConnectNotice platforms={missing} className="mt-4" />}
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="resgates">
          <SectionTitle>
            <span id="resgates">Meus resgates</span>
          </SectionTitle>
          {data.redemptions.length ? (
            <ul className="card divide-y divide-blush-200/10 p-2">
              {data.redemptions.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 px-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{r.itemName}</p>
                    <p className="text-xs text-ink-400">
                      {dateFmt.format(r.createdAt)}
                      {r.chestName ? ` • prêmio do Baú ${r.chestName}` : ""}
                      {r.chestOpeningId !== null && r.status !== "pending" && r.userInput ? ` • char ${r.userInput}` : ""}
                    </p>
                  </div>
                  <span className={`chip ${STATUS_LABEL[r.status].cls}`}>{STATUS_LABEL[r.status].text}</span>
                  {r.chestOpeningId === null && <Points value={r.cost} className="text-sm text-ink-300" />}
                  {r.chestOpeningId !== null && r.status === "pending" && (
                    <form action={rubiniNickAction} className="w-full">
                      <input type="hidden" name="id" value={r.id} />
                      <label htmlFor={`nick-${r.id}`} className={`mb-1 block text-xs font-bold ${r.userInput ? "text-ink-300" : "text-amber-200"}`}>
                        {r.userInput ? "Nick do char que vai receber" : "Informe o nick do char que vai receber as coins"}
                      </label>
                      <div className="flex gap-2">
                        <input id={`nick-${r.id}`} name="nick" defaultValue={r.userInput ?? lastNick} required maxLength={60} autoComplete="off" className="input py-2 text-sm" />
                        <button className="btn btn-primary px-4 py-2 text-sm">{r.userInput ? "Corrigir" : "Salvar"}</button>
                      </div>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState emoji="🎁">Você ainda não resgatou nada.</EmptyState>
          )}
        </section>

        <section aria-labelledby="historico">
          <SectionTitle>
            <span id="historico">Histórico de Kruso Points</span>
          </SectionTitle>
          {data.ledger.length ? (
            <ul className="card divide-y divide-blush-200/10 p-2">
              {data.ledger.map((l) => (
                <li key={l.id} className="flex items-center gap-3 px-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{l.description}</p>
                    <p className="text-xs text-ink-400">{dateFmt.format(l.updatedAt)}</p>
                  </div>
                  <span className={`font-display font-semibold tabular-nums ${l.amount >= 0 ? "text-blush-300" : "text-ink-300"}`}>
                    {l.amount >= 0 ? "+" : ""}
                    {l.amount.toLocaleString("pt-BR")}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState emoji="⏳">Seus Kruso Points aparecem aqui a partir da próxima live.</EmptyState>
          )}
        </section>
      </div>

      <section aria-labelledby="extensao">
        <SectionTitle>
          <span id="extensao">Extensão conectada</span>
        </SectionTitle>
        {data.extensionTokens.length ? (
          <ul className="card divide-y divide-blush-200/10 p-2">
            {data.extensionTokens.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-3 px-3 py-3">
                <span className="text-xl">🔔</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{t.label}</p>
                  <p className="text-xs text-ink-400">
                    conectada em {dateFmt.format(t.createdAt)}
                    {t.lastUsedAt ? ` • último sinal ${dateFmt.format(t.lastUsedAt)}` : ""}
                  </p>
                </div>
                <form action={revokeExtensionAction}>
                  <input type="hidden" name="id" value={t.id} />
                  <button className="btn btn-ghost text-sm">Desconectar</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState emoji="🔔">
            Nenhuma extensão conectada. <Link href="/extensao" className="text-blush-300 underline">Saiba como a extensão ajuda a somar Kruso Points</Link>.
          </EmptyState>
        )}
      </section>

      <section className="flex flex-col gap-4 border-t border-blush-200/10 pt-8 sm:flex-row sm:items-start sm:justify-between">
        <form action={logoutAction}>
          <button className="btn btn-soft">Sair da conta</button>
        </form>
        <details className="max-w-md rounded-3xl border border-rose-400/20 p-4 text-sm">
          <summary className="cursor-pointer font-bold text-rose-200">Excluir minha conta</summary>
          <p className="mt-3 text-ink-300">
            Apaga seu perfil, contas conectadas, horas, Kruso Points, boosts e resgates. Não dá para desfazer. Digite <b>EXCLUIR</b> para confirmar.
          </p>
          <form action={deleteAccountAction} className="mt-3 flex gap-2">
            <input name="confirm" className="input" placeholder="EXCLUIR" aria-label="Confirmação" autoComplete="off" />
            <button className="btn btn-danger">Excluir</button>
          </form>
        </details>
      </section>
    </div>
  );
}
