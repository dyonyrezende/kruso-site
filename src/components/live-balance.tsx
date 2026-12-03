"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { Points } from "./ui";

/** O contador credita uma vez por minuto: conferir a cada 30 s mostra o crédito em, no máximo, meio minuto. */
const CHECK_EVERY_MS = 30_000;
/** Evita conferir de novo em seguida (ex: alternar de aba várias vezes). */
const MIN_GAP_MS = 5_000;

/** at: hora do servidor em que o saldo foi lido. Entre dois saldos, vale o mais recente. */
type Balance = { points: number; at: number };

// Um só para a página toda: o saldo do menu e o do conteúdo mostram sempre o mesmo valor.
let latest: Balance | null = null;
let lastCheck = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function offer(balance: Balance) {
  if (latest && latest.at >= balance.at) return;
  latest = balance;
  listeners.forEach((notify) => notify());
}

async function check() {
  if (document.visibilityState !== "visible" || Date.now() - lastCheck < MIN_GAP_MS) return;
  lastCheck = Date.now();
  try {
    const res = await fetch("/api/saldo", { cache: "no-store" });
    if (res.status === 401) stop(); // a sessão acabou
    else if (res.ok) offer((await res.json()) as Balance);
  } catch {
    // Sem internet: tenta de novo na próxima.
  }
}

function start() {
  lastCheck = Date.now(); // a página acabou de chegar do servidor
  timer = setInterval(check, CHECK_EVERY_MS);
  document.addEventListener("visibilitychange", check);
}

function stop() {
  clearInterval(timer);
  document.removeEventListener("visibilitychange", check);
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  if (listeners.size === 1) start();
  return () => {
    listeners.delete(notify);
    if (!listeners.size) stop();
  };
}

/**
 * Saldo que se atualiza sozinho enquanto a aba está visível (e na hora em que a pessoa volta para ela).
 * refreshPage: quando o saldo muda, busca também o resto da página (histórico, horas, o que dá para resgatar).
 */
export function LiveBalance({ points, at, refreshPage = false, className }: Balance & { refreshPage?: boolean; className?: string }) {
  const router = useRouter();
  const current = useSyncExternalStore(subscribe, () => latest, () => null);
  const newer = current && current.at > at ? current : null;

  useEffect(() => offer({ points, at }), [points, at]);

  useEffect(() => {
    if (refreshPage && newer && newer.points !== points) router.refresh();
  }, [refreshPage, newer, points, router]);

  return <Points value={newer ? newer.points : points} className={className} />;
}
