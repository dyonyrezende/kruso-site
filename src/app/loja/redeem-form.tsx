"use client";

import { useActionState, useState } from "react";
import { redeemAction, type RedeemState } from "./actions";

export function RedeemForm({
  itemId,
  itemName,
  cost,
  inputLabel,
  canAfford,
}: {
  itemId: number;
  itemName: string;
  cost: number;
  inputLabel: string | null;
  canAfford: boolean;
}) {
  const [state, action, pending] = useActionState<RedeemState, FormData>(redeemAction, null);
  const [confirming, setConfirming] = useState(false);

  if (state?.ok) {
    return (
      <p role="status" className="rounded-2xl bg-blush-400/15 px-4 py-3 text-sm font-semibold text-blush-100">
        {state.message}
      </p>
    );
  }

  if (!confirming) {
    return (
      <div className="space-y-2">
        <button type="button" className="btn btn-primary w-full" disabled={!canAfford} onClick={() => setConfirming(true)}>
          {canAfford ? "Resgatar" : "Kruso Points insuficientes"}
        </button>
        {state && !state.ok && <p role="alert" className="text-sm text-rose-200">{state.message}</p>}
      </div>
    );
  }

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="itemId" value={itemId} />
      {inputLabel && (
        <div>
          <label htmlFor={`input-${itemId}`} className="label">
            {inputLabel}
          </label>
          <input id={`input-${itemId}`} name="input" className="input" required maxLength={200} autoFocus />
        </div>
      )}
      <p className="text-sm text-ink-300">
        Trocar <b className="text-blush-100">{cost.toLocaleString("pt-BR")} Kruso Points</b> por “{itemName}”?
      </p>
      <div className="flex gap-2">
        <button className="btn btn-primary flex-1" disabled={pending}>
          {pending ? "Resgatando…" : "Confirmar"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setConfirming(false)} disabled={pending}>
          Voltar
        </button>
      </div>
      {state && !state.ok && <p role="alert" className="text-sm text-rose-200">{state.message}</p>}
    </form>
  );
}
