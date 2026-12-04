import type { Metadata } from "next";
import Image from "next/image";
import { Suspense, type ReactNode } from "react";
import { PlatformIcon } from "@/components/icons";
import { Avatar, EmptyState, Flash, ItemIcon, PageHeader, Points, SectionTitle, Skeleton, param } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/session";
import { isConfigured } from "@/lib/auth/providers";
import { CHANCE_TOTAL, formatChance, prizeColor, prizeTitle } from "@/lib/chest-prizes";
import { getChests, type ChestRow } from "@/lib/chests";
import { DEV_TOOLS, PLATFORMS, PLATFORM_INFO, type Platform } from "@/lib/config";
import { CHAT_PLATFORMS, PLATFORM_COUNT, platformList } from "@/lib/platform-text";
import { getSettings } from "@/lib/points/settings";
import { getAdminOverview, getLiveStatuses, getStoreItems, searchUsers, type StoreItem } from "@/lib/queries";
import {
  adjustPointsAction,
  deleteItemAction,
  deliverAction,
  devSeedItemsAction,
  devSimulateMinutesAction,
  devToggleLiveAction,
  disconnectChannelAction,
  refundAction,
  saveChestAction,
  saveItemAction,
  saveSettingsAction,
} from "./actions";

export const metadata: Metadata = { title: "Painel da streamer", robots: { index: false } };

const dateFmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
const timeFmt = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

/** O que a conexão do canal libera em cada plataforma. */
const CONNECTION_HELP: Record<Platform, string> = {
  twitch: "Lê quem está no chat (inclui quem assiste sem falar). Conecte a conta da streamer ou de uma moderadora.",
  kick: "Recebe as mensagens do chat por webhook. Conecte a conta da streamer.",
  youtube: "Detecta a live e lê as mensagens do chat. Conecte a conta Google dona do canal.",
};

export default function PainelPage({ searchParams }: PageProps<"/painel">) {
  return (
    <Suspense fallback={<div className="space-y-6"><Skeleton className="h-24" /><Skeleton className="h-64" /><Skeleton className="h-64" /></div>}>
      <Panel searchParams={searchParams} />
    </Suspense>
  );
}

async function Panel({ searchParams }: { searchParams: PageProps<"/painel">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const search = param(sp, "busca")?.trim() ?? "";
  const [overview, live, items, chests, settings, found] = await Promise.all([
    getAdminOverview(),
    getLiveStatuses(),
    getStoreItems({ includeInactive: true }),
    getChests({ includeInactive: true }),
    getSettings(),
    search ? searchUsers(search) : Promise.resolve([]),
  ]);
  const connections = new Map(overview.connections.map((c) => [c.platform, c]));

  return (
    <div className="space-y-14">
      <div>
        <PageHeader eyebrow="só para a streamer" title="Painel 🎀" />
        <Flash ok={param(sp, "ok")} erro={param(sp, "erro")} detalhe={param(sp, "detalhe")} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="pessoas contando agora">
            {overview.lastTick ? `${overview.lastTick.viewers}` : "—"}
            <span className="block text-xs font-normal text-ink-400">
              {overview.lastTick ? `último minuto: ${timeFmt.format(overview.lastTick.minute)}` : "o contador ainda não rodou"}
            </span>
          </Stat>
          <Stat label="pessoas cadastradas">{overview.totals.users.toLocaleString("pt-BR")}</Stat>
          <Stat label="Kruso Points em circulação">
            <Points value={overview.totals.points} />
          </Stat>
        </div>
      </div>

      <section aria-labelledby="canais">
        <SectionTitle>
          <span id="canais">Canais e contagem</span>
        </SectionTitle>
        <ul className={`grid gap-4 ${PLATFORMS.length > 2 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          {PLATFORMS.map((p) => {
            const conn = connections.get(p);
            const s = live[p];
            return (
              <li key={p} className="card flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <span style={{ color: PLATFORM_INFO[p].accent }}>
                    <PlatformIcon platform={p} className="size-5" />
                  </span>
                  <span className="font-bold">{PLATFORM_INFO[p].name}</span>
                  <span className={`chip ml-auto ${s?.isLive ? "bg-blush-500 text-white" : "bg-ink-700 text-ink-300"}`}>
                    {s?.isLive ? "ao vivo" : "offline"}
                  </span>
                </div>
                <p className="text-sm text-ink-300">{CONNECTION_HELP[p]}</p>
                {!conn && isConfigured(p) && (
                  <p className="text-xs text-amber-200">Canal não conectado: ninguém ganha Kruso Points pelo chat {platformList("de", "e", [p])}.</p>
                )}
                {s?.error && <p className="text-xs text-amber-200">Status: {s.error}</p>}
                {conn?.lastError && <p className="text-xs text-rose-200">Conexão: {conn.lastError}</p>}
                <div className="mt-auto">
                  {conn ? (
                    <div className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-sm">
                        Conectado como <b>{conn.username}</b>
                      </span>
                      <form action={disconnectChannelAction}>
                        <input type="hidden" name="platform" value={p} />
                        <button className="btn btn-ghost px-3 py-1.5 text-xs">Desconectar</button>
                      </form>
                    </div>
                  ) : isConfigured(p) ? (
                    <a href={`/api/auth/${p}?intent=broadcaster&next=/painel`} className="btn btn-primary w-full">
                      Conectar canal
                    </a>
                  ) : (
                    <p className="text-xs text-ink-400">Defina as chaves de {PLATFORM_INFO[p].name} no .env para conectar.</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="resgates">
        <SectionTitle>
          <span id="resgates">Resgates para entregar ({overview.pending.length})</span>
        </SectionTitle>
        {overview.pending.length ? (
          <ul className="card divide-y divide-blush-200/10 p-2">
            {overview.pending.map((r) => {
              const chestPrize = r.chestOpeningId !== null;
              const waitingNick = chestPrize && !r.userInput;
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-3 px-3 py-3">
                  <Avatar src={r.userAvatar} name={r.userName} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {r.userName} <span className="font-normal text-ink-300">{chestPrize ? "ganhou" : "resgatou"}</span> {r.itemName}
                      {chestPrize && <span className="font-normal text-ink-300"> no Baú {r.chestName}</span>}
                    </p>
                    {waitingNick ? (
                      <p className="mt-0.5 text-sm text-amber-200">Esperando a pessoa informar o nick do char.</p>
                    ) : (
                      r.userInput && (
                        <p className="mt-0.5 break-words text-sm text-blush-200">
                          {chestPrize && <span className="text-ink-300">Char: </span>}“{r.userInput}”
                        </p>
                      )
                    )}
                    <p className="text-xs text-ink-400">
                      {dateFmt.format(r.createdAt)} • {r.cost.toLocaleString("pt-BR")} Kruso Points{chestPrize ? " (preço do baú)" : ""}
                    </p>
                  </div>
                  <form action={deliverAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className="btn btn-primary px-4 py-2 text-sm" disabled={waitingNick}>
                      Entregue
                    </button>
                  </form>
                  <form action={refundAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className="btn btn-ghost px-4 py-2 text-sm">Devolver Kruso Points</button>
                  </form>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState emoji="✨">Nenhum resgate esperando.</EmptyState>
        )}
        {overview.recent.length > 0 && (
          <details className="mt-3 text-sm text-ink-300">
            <summary className="cursor-pointer font-bold">Últimos resolvidos</summary>
            <ul className="mt-2 space-y-1">
              {overview.recent.map((r) => (
                <li key={r.id}>
                  {dateFmt.format(r.updatedAt)}: {r.userName}, {r.itemName} ({r.status === "delivered" ? "entregue" : "devolvido"})
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <section aria-labelledby="itens">
        <SectionTitle>
          <span id="itens">Itens da lojinha</span>
        </SectionTitle>
        <div className="space-y-3">
          {items.map((item) => (
            <details key={item.id} className="card p-0">
              <summary className="flex cursor-pointer items-center gap-3 px-5 py-4">
                <ItemIcon item={item} size={28} />
                <span className="min-w-0 flex-1 truncate font-bold">{item.name}</span>
                {!item.active && <span className="chip bg-ink-700 text-ink-300">escondido</span>}
                {item.stock !== null && <span className="chip">estoque {item.stock}</span>}
                <Points value={item.cost} className="text-blush-200" />
              </summary>
              <div className="border-t border-blush-200/10 px-5 py-5">
                <ItemForm item={item} />
                <form action={deleteItemAction} className="mt-3">
                  <input type="hidden" name="id" value={item.id} />
                  <button className="btn btn-danger px-4 py-2 text-sm">Apagar item</button>
                </form>
              </div>
            </details>
          ))}
          <details className="card p-0" open={!items.length}>
            <summary className="cursor-pointer px-5 py-4 font-bold text-blush-200">+ Novo item</summary>
            <div className="border-t border-blush-200/10 px-5 py-5">
              <ItemForm />
            </div>
          </details>
        </div>
      </section>

      <section aria-labelledby="baus">
        <SectionTitle>
          <span id="baus">Baús</span>
        </SectionTitle>
        <p className="-mt-2 mb-4 text-ink-300">
          Defina o preço e a chance de cada prêmio. O baú só aparece no site depois de marcado como “no site”, com preço maior
          que zero e chances somando 100%. As chances ficam visíveis para todo mundo na página dos baús.
        </p>
        <div className="space-y-3">
          {chests.map((chest) => (
            <ChestForm key={chest.id} chest={chest} />
          ))}
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="configuracoes">
          <SectionTitle>
            <span id="configuracoes">Regras dos Kruso Points</span>
          </SectionTitle>
          <form action={saveSettingsAction} className="card space-y-4">
            <div>
              <label className="label" htmlFor="pointsPerMinute">Kruso Points por minuto assistido</label>
              <input id="pointsPerMinute" name="pointsPerMinute" type="number" min={0} max={1000} defaultValue={settings.pointsPerMinute} className="input" />
              <p className="mt-1 text-xs text-ink-400">Assistir em duas plataformas ao mesmo tempo não conta em dobro.</p>
            </div>
            <div>
              <label className="label" htmlFor="chatWindowMinutes">Uma mensagem no chat ({CHAT_PLATFORMS.map((p) => PLATFORM_INFO[p].name).join("/")}) conta presença por</label>
              <div className="flex items-center gap-2">
                <input id="chatWindowMinutes" name="chatWindowMinutes" type="number" min={1} max={60} defaultValue={settings.chatWindowMinutes} className="input w-28" />
                <span className="text-ink-300">minutos</span>
              </div>
            </div>
            <button className="btn btn-primary">Salvar regras</button>
          </form>
        </section>

        <section aria-labelledby="ajuste">
          <SectionTitle>
            <span id="ajuste">Dar ou tirar Kruso Points</span>
          </SectionTitle>
          <div className="card space-y-4">
            <form className="flex gap-2" action="/painel#ajuste">
              <input name="busca" defaultValue={search} placeholder="Nome ou usuário em qualquer plataforma" className="input" aria-label="Buscar pessoa" />
              <button className="btn btn-soft">Buscar</button>
            </form>
            {search && !found.length && <p className="text-sm text-ink-400">Ninguém encontrado com “{search}”.</p>}
            {found.map((u) => (
              <form key={u.id} action={adjustPointsAction} className="rounded-2xl bg-ink-950/40 p-3">
                <input type="hidden" name="userId" value={u.id} />
                <div className="mb-2 flex items-center gap-2">
                  <Avatar src={u.avatarUrl} name={u.displayName} size={28} />
                  <span className="flex-1 truncate font-semibold">{u.displayName}</span>
                  <Points value={u.points} className="text-sm text-blush-200" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <input name="amount" type="number" placeholder="+100 ou -50" className="input w-32" aria-label="Kruso Points" required />
                  <input name="reason" placeholder="Motivo (aparece no histórico)" className="input flex-1" aria-label="Motivo" />
                  <button className="btn btn-primary">Aplicar</button>
                </div>
              </form>
            ))}
          </div>
        </section>
      </div>

      {DEV_TOOLS && (
        <section aria-labelledby="testes" className="rounded-[1.75rem] border border-dashed border-amber-300/30 p-6">
          <h2 id="testes" className="mb-1 text-xl font-semibold text-amber-100">Testes (só em desenvolvimento)</h2>
          <p className="mb-4 text-sm text-ink-300">
            Live simulada: <b>{settings.simulateLive ? "ligada" : "desligada"}</b>. Com ela ligada, as {PLATFORM_COUNT} plataformas aparecem ao vivo.
          </p>
          <div className="flex flex-wrap gap-2">
            <form action={devToggleLiveAction}>
              <button className="btn btn-soft">{settings.simulateLive ? "Desligar live simulada" : "Ligar live simulada"}</button>
            </form>
            <form action={devSimulateMinutesAction}>
              <button className="btn btn-soft">Simular 10 min assistindo (eu)</button>
            </form>
            {!items.length && (
              <form action={devSeedItemsAction}>
                <button className="btn btn-soft">Criar itens de exemplo</button>
              </form>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="card p-5">
      <p className="text-sm font-bold text-ink-300">{label}</p>
      <div className="mt-1 font-display text-3xl font-semibold text-blush-50">{children}</div>
    </div>
  );
}

function ChestForm({ chest }: { chest: ChestRow }) {
  const total = chest.prizes.reduce((s, p) => s + p.chance, 0);
  return (
    <details className="card p-0">
      <summary className="flex cursor-pointer flex-wrap items-center gap-3 px-5 py-4">
        <Image src={chest.imageUrl} alt="" width={402} height={284} sizes="64px" className="h-auto w-16" />
        <span className="min-w-0 flex-1 truncate font-bold">Baú {chest.name}</span>
        {chest.active ? <span className="chip">no site</span> : <span className="chip bg-ink-700 text-ink-300">escondido</span>}
        {total !== CHANCE_TOTAL && <span className="chip bg-amber-300/15 text-amber-200">chances somam {formatChance(total)}</span>}
        <Points value={chest.cost} className="text-blush-200" />
      </summary>
      <form action={saveChestAction} className="space-y-5 border-t border-blush-200/10 px-5 py-5">
        <input type="hidden" name="id" value={chest.id} />
        <div className="max-w-xs">
          <label className="label" htmlFor={`chest-cost-${chest.id}`}>Preço (Kruso Points)</label>
          <input id={`chest-cost-${chest.id}`} name="cost" type="number" min={0} defaultValue={chest.cost} className="input" required />
        </div>
        <fieldset>
          <legend className="label">Chance de cada prêmio (%)</legend>
          <ul className="grid gap-2 sm:grid-cols-2">
            {chest.prizes.map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-ink-950/40 px-3 py-2">
                <span className="size-3 shrink-0 rounded-sm" style={{ background: prizeColor(p.kind, p.amount) }} />
                <label htmlFor={`chance-${p.id}`} className="min-w-0 flex-1 text-sm font-semibold">
                  {prizeTitle(p.kind, p.amount)}
                </label>
                <input
                  id={`chance-${p.id}`}
                  name={`chance-${p.id}`}
                  inputMode="decimal"
                  defaultValue={(p.chance / 10).toLocaleString("pt-BR")}
                  className="input w-24 text-right"
                  required
                />
                <span className="text-ink-300">%</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-400">Aceita uma casa decimal (ex: 12,5). Para ir ao site, a soma precisa dar 100%.</p>
        </fieldset>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="active" defaultChecked={chest.active} className="size-4 accent-blush-400" />
          <span className="font-semibold">Baú no site</span>
        </label>
        <button className="btn btn-primary">Salvar baú</button>
      </form>
    </details>
  );
}

function ItemForm({ item }: { item?: StoreItem }) {
  const key = item?.id ?? "novo";
  return (
    <form action={saveItemAction} className="grid gap-4 sm:grid-cols-6">
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="sm:col-span-1">
        <label className="label" htmlFor={`emoji-${key}`}>Emoji</label>
        <input id={`emoji-${key}`} name="emoji" defaultValue={item?.emoji ?? "🎁"} className="input text-center text-xl" maxLength={8} />
      </div>
      <div className="sm:col-span-3">
        <label className="label" htmlFor={`name-${key}`}>Nome</label>
        <input id={`name-${key}`} name="name" defaultValue={item?.name} className="input" required maxLength={80} />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={`cost-${key}`}>Custo (Kruso Points)</label>
        <input id={`cost-${key}`} name="cost" type="number" min={1} defaultValue={item?.cost ?? 500} className="input" required />
      </div>
      <div className="sm:col-span-6">
        <label className="label" htmlFor={`image-${key}`}>Imagem (opcional, aparece no lugar do emoji)</label>
        <input
          id={`image-${key}`}
          name="imageUrl"
          defaultValue={item?.imageUrl ?? ""}
          placeholder="/assets/resgates.png ou https://..."
          className="input"
          maxLength={500}
        />
        <p className="mt-1 text-xs text-ink-400">Arquivos do site ficam na pasta public/ do projeto (ex: public/assets/resgates.png vira /assets/resgates.png).</p>
      </div>
      <div className="sm:col-span-6">
        <label className="label" htmlFor={`description-${key}`}>Descrição</label>
        <textarea id={`description-${key}`} name="description" defaultValue={item?.description} className="input min-h-20" maxLength={300} />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={`stock-${key}`}>Estoque</label>
        <input id={`stock-${key}`} name="stock" type="number" min={0} defaultValue={item?.stock ?? ""} placeholder="ilimitado" className="input" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={`limit-${key}`}>Limite por pessoa</label>
        <input id={`limit-${key}`} name="perUserLimit" type="number" min={1} defaultValue={item?.perUserLimit ?? ""} placeholder="sem limite" className="input" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={`order-${key}`}>Ordem</label>
        <input id={`order-${key}`} name="sortOrder" type="number" defaultValue={item?.sortOrder ?? 0} className="input" />
      </div>
      <div className="sm:col-span-4">
        <label className="label" htmlFor={`input-${key}`}>Pedir um texto ao resgatar (opcional)</label>
        <input id={`input-${key}`} name="inputLabel" defaultValue={item?.inputLabel ?? ""} placeholder="ex: Seu nick no jogo" className="input" maxLength={80} />
      </div>
      <label className="flex items-center gap-2 self-end pb-3 sm:col-span-2">
        <input type="checkbox" name="active" defaultChecked={item?.active ?? true} className="size-4 accent-blush-400" />
        <span className="font-semibold">Visível na lojinha</span>
      </label>
      <div className="sm:col-span-6">
        <button className="btn btn-primary">{item ? "Salvar alterações" : "Criar item"}</button>
      </div>
    </form>
  );
}
