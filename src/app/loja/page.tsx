import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LiveBalance } from "@/components/live-balance";
import { EmptyState, ItemIcon, PageHeader, Points, Skeleton } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth/session";
import { getStoreItems } from "@/lib/queries";
import { RedeemForm } from "./redeem-form";

export const metadata: Metadata = { title: "Lojinha" };

export default function LojaPage() {
  return (
    <>
      <PageHeader eyebrow="lojinha" title="Troque seus Kruso Points por mimos 🎀">
        Os pedidos vão direto para a streamer. Quando ela entregar, o status muda na sua conta.
      </PageHeader>
      <Suspense
        fallback={
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-72" />
            <Skeleton className="h-72" />
            <Skeleton className="h-72" />
          </div>
        }
      >
        <Store />
      </Suspense>
    </>
  );
}

async function Store() {
  const [items, user] = await Promise.all([getStoreItems(), getCurrentUser()]);

  return (
    <>
      <div className="card mb-8 flex flex-wrap items-center gap-4 p-5">
        {user ? (
          <>
            <span className="text-ink-300">Seu saldo:</span>
            <LiveBalance points={user.points} at={user.readAt} refreshPage className="text-2xl text-blush-50" />
            <Link href="/conta" className="btn btn-ghost ml-auto text-sm">
              Ver histórico
            </Link>
          </>
        ) : (
          <>
            <span className="text-ink-300">Entre para ver seu saldo e resgatar itens.</span>
            <Link href="/entrar?next=/loja" className="btn btn-primary ml-auto">
              Entrar
            </Link>
          </>
        )}
      </div>

      {!items.length ? (
        <EmptyState emoji="🎀">A lojinha está sendo arrumada. Volte logo!</EmptyState>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const soldOut = item.stock !== null && item.stock <= 0;
            return (
              <li key={item.id} className="card flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-16 place-items-center rounded-3xl bg-blush-500/15"><ItemIcon item={item} size={40} /></span>
                  <div className="flex flex-col items-end gap-1">
                    {item.stock !== null && (
                      <span className={`chip ${soldOut ? "bg-ink-700 text-ink-300" : ""}`}>
                        {soldOut ? "esgotado" : `${item.stock} restante${item.stock === 1 ? "" : "s"}`}
                      </span>
                    )}
                    {item.perUserLimit !== null && <span className="chip bg-ink-700 text-ink-300">até {item.perUserLimit} por pessoa</span>}
                  </div>
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-semibold text-blush-50">{item.name}</h2>
                  {item.description && <p className="mt-1 text-sm text-ink-300">{item.description}</p>}
                </div>
                <Points value={item.cost} className="text-2xl text-blush-200" />
                {soldOut ? (
                  <button className="btn btn-soft w-full" disabled>
                    Esgotado
                  </button>
                ) : user ? (
                  <RedeemForm
                    itemId={item.id}
                    itemName={item.name}
                    cost={item.cost}
                    inputLabel={item.inputLabel}
                    canAfford={user.points >= item.cost}
                  />
                ) : (
                  <Link href="/entrar?next=/loja" className="btn btn-soft w-full">
                    Entre para resgatar
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
