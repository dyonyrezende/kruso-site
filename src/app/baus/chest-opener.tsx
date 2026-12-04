"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Points } from "@/components/ui";
import {
  BOOST_ICON,
  RUBINI_ICON,
  formatChance,
  prizeCaption,
  prizeColor,
  prizeShort,
  prizeTitle,
  type ChestView,
  type PrizeView,
} from "@/lib/chest-prizes";
import { openChestAction, saveRubiniNickAction } from "./actions";

/** Cards na faixa do giro, o card do prêmio (fica sob a marca no fim) e o card sob a marca no começo. */
const STRIP = 64;
const WIN = 56;
const START = 4;
/** Antes de abrir: faixa parada com este card sob a marca. */
const PREVIEW_AT = 8;
const SPIN_MS = 6200;

type Spin = { token: number; items: PrizeView[]; done: boolean; redemptionId: number | null };

/** Cards de enchimento: sorteados com as mesmas chances do baú (sem "quase ganhou" forçado). */
function fillerPick(prizes: PrizeView[]): PrizeView {
  const total = prizes.reduce((s, p) => s + p.chance, 0);
  if (!total) return prizes[Math.floor(Math.random() * prizes.length)];
  let r = Math.random() * total;
  for (const p of prizes) {
    r -= p.chance;
    if (r < 0) return p;
  }
  return prizes[prizes.length - 1];
}

/** Largura de um card, distância entre cards e o centro da faixa (onde fica a marca). */
function measure(reel: HTMLElement | null, strip: HTMLElement | null) {
  const first = strip?.firstElementChild;
  if (!reel || !strip || !first) return null;
  const w = first.getBoundingClientRect().width;
  const gap = parseFloat(getComputedStyle(strip).columnGap) || 8;
  return { w, step: w + gap, center: reel.clientWidth / 2 };
}

/* ---------------------------- som (gerado no navegador) ---------------------------- */

let audioCtx: AudioContext | null = null;
function audio() {
  audioCtx ??= new AudioContext();
  return audioCtx;
}
function tone(freq: number, at: number, duration: number, gain = 0.12) {
  try {
    const a = audio(), t = a.currentTime + at, osc = a.createOscillator(), vol = a.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);
    vol.gain.setValueAtTime(0.0001, t);
    vol.gain.exponentialRampToValueAtTime(gain, t + 0.005);
    vol.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(vol).connect(a.destination);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  } catch {
    // navegador sem áudio
  }
}
const tick = () => tone(1900, 0, 0.035, 0.06);
function fanfare(prize: PrizeView) {
  if (prize.kind === "nothing") {
    tone(330, 0, 0.25, 0.1);
    tone(262, 0.18, 0.4, 0.1);
    return;
  }
  const level = ["#4b8bff", "#9b5cff", "#f23d93", "#ff6a3d", "#ffc93d"].indexOf(prizeColor(prize.kind, prize.amount)) + 2;
  [784, 988, 1175, 1568, 2093, 2637].slice(0, level).forEach((f, i) => tone(f, i * 0.09, 0.5));
}

/* ------------------------------------ componente ------------------------------------ */

export function ChestOpener({ chests, points, lastNick }: { chests: ChestView[]; points: number | null; lastNick: string }) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [spin, setSpin] = useState<Spin | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sound, setSound] = useState(true);
  // Saldo: o que veio do servidor ou o devolvido ao abrir (o que for mais novo).
  const [balance, setBalance] = useState(points);
  const [seenPoints, setSeenPoints] = useState(points);
  if (points !== seenPoints) {
    setSeenPoints(points);
    setBalance(points);
  }
  // Último nick salvo nesta página (o que veio do servidor pode estar desatualizado até o próximo refresh).
  const [savedNick, setSavedNick] = useState<string | null>(null);
  const reelRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const tokenRef = useRef(0);
  const soundRef = useRef(sound);
  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  const chest = chests.find((c) => c.id === selectedId) ?? null;
  const spinning = Boolean(spin && !spin.done);
  const busy = waiting || spinning;
  const result = spin?.done ? spin.items[WIN] : null;
  const items = spin ? spin.items : chest ? Array.from({ length: 24 }, (_, i) => chest.prizes[i % chest.prizes.length]) : [];

  // Faixa parada, antes de abrir.
  useLayoutEffect(() => {
    if (!chest || spin) return;
    const place = () => {
      const g = measure(reelRef.current, stripRef.current);
      if (g && stripRef.current) stripRef.current.style.transform = `translateX(${g.center - (PREVIEW_AT * g.step + g.w / 2)}px)`;
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [chest, spin]);

  // O giro: dispara, desacelera e para com o card do prêmio sob a marca (em um ponto qualquer dele).
  useLayoutEffect(() => {
    if (!spin || spin.done) return;
    const strip = stripRef.current, g = measure(reelRef.current, strip);
    if (!strip || !g) return;
    const startX = g.center - (START * g.step + g.w / 2);
    const endX = g.center - (WIN * g.step + 14 + Math.random() * (g.w - 28));
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    strip.style.transform = `translateX(${startX}px)`;
    const anim = strip.animate([{ transform: `translateX(${startX}px)` }, { transform: `translateX(${endX}px)` }], {
      duration: reduce ? 1200 : SPIN_MS,
      easing: "cubic-bezier(.08,.6,.1,1)",
      fill: "forwards",
    });
    let raf = 0, last = START, lastTick = 0;
    const frame = () => {
      const x = new DOMMatrixReadOnly(getComputedStyle(strip).transform).m41;
      const idx = Math.floor((g.center - x) / g.step);
      if (idx !== last) {
        last = idx;
        const now = performance.now();
        if (soundRef.current && now - lastTick > 28) {
          lastTick = now;
          tick();
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    anim.finished.then(
      () => {
        cancelAnimationFrame(raf);
        strip.style.transform = `translateX(${endX}px)`;
        anim.cancel();
        setSpin((s) => (s && s.token === spin.token ? { ...s, done: true } : s));
        if (soundRef.current) fanfare(spin.items[WIN]);
        router.refresh(); // saldo do menu, histórico e boosts
      },
      () => cancelAnimationFrame(raf),
    );
    return () => {
      cancelAnimationFrame(raf);
      anim.cancel();
    };
  }, [spin, router]);

  function choose(id: string) {
    if (busy) return;
    setSelectedId(id);
    setSpin(null);
    setError(null);
  }

  async function open() {
    if (!chest || busy) return;
    if (sound) audio().resume().catch(() => {}); // o áudio só pode começar num clique
    setWaiting(true);
    setError(null);
    const res = await openChestAction(chest.id);
    setWaiting(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setBalance(res.points);
    const won = chest.prizes.find((p) => p.id === res.prizeId) ?? { id: res.prizeId, kind: res.kind, amount: res.amount, chance: 0 };
    tokenRef.current += 1;
    setSpin({
      token: tokenRef.current,
      items: Array.from({ length: STRIP }, (_, i) => (i === WIN ? won : fillerPick(chest.prizes))),
      done: false,
      redemptionId: res.redemptionId,
    });
  }

  const short = balance !== null && chest !== null && balance < chest.cost;

  return (
    <div>
      <p className="mb-3 text-sm font-extrabold text-blush-300">Escolha o baú</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="group" aria-label="Baús">
        {chests.map((c) => (
          <button key={c.id} type="button" className="chest-pick" aria-pressed={c.id === selectedId} disabled={busy} onClick={() => choose(c.id)}>
            <Image src={c.imageUrl} alt="" width={402} height={284} sizes="(min-width: 640px) 240px, 45vw" className="h-auto w-full max-w-52" />
            <span className="font-display text-lg font-semibold text-blush-50">{c.name}</span>
            <Points value={c.cost} className="text-sm text-blush-200" />
          </button>
        ))}
      </div>

      {!chest ? (
        <div className="mt-6 rounded-3xl border border-dashed border-blush-200/15 px-6 py-10 text-center text-ink-300">
          Escolha um baú para ver os prêmios e as chances.
        </div>
      ) : (
        <section className="card mt-6 p-5 sm:p-7" aria-label={`Baú ${chest.name}`}>
          <div className="flex flex-wrap items-center gap-5">
            <Image src={chest.imageUrl} alt="" width={402} height={284} sizes="192px" className="h-auto w-40 drop-shadow-[0_12px_22px_rgb(0_0_0/.55)] sm:w-48" />
            <div className="min-w-56 flex-1">
              <h2 className="text-2xl font-semibold text-blush-50">Baú {chest.name}</h2>
              <p className="mt-1 text-sm text-ink-300">O que pode sair:</p>
              <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-300">
                {chest.prizes.map((p) => (
                  <li key={p.id} className="flex items-center gap-1.5">
                    <span className="size-2.5 shrink-0 rounded-sm" style={{ background: prizeColor(p.kind, p.amount) }} />
                    <span>
                      {prizeTitle(p.kind, p.amount)} <b className="whitespace-nowrap text-blush-100">{formatChance(p.chance)}</b>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div ref={reelRef} className="reel mt-6 -mx-5 sm:-mx-7" aria-hidden="true">
            <div className="reel-marker" />
            <div ref={stripRef} className={`reel-strip ${result ? "is-done" : ""}`}>
              {items.map((p, i) => (
                <PrizeCard key={i} prize={p} win={Boolean(result) && i === WIN} />
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            {balance === null ? (
              <Link href="/entrar?next=/baus" className="btn btn-primary px-8 py-3 text-base">
                Entre para abrir
              </Link>
            ) : (
              <button type="button" className="btn btn-primary px-8 py-3 text-base" onClick={open} disabled={busy || short}>
                {waiting ? "Abrindo…" : spinning ? "Girando…" : short ? "Kruso Points insuficientes" : (
                  <>
                    {result ? "Abrir de novo" : "Abrir"} por <Points value={chest.cost} />
                  </>
                )}
              </button>
            )}
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-ink-300">
              <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} className="size-4 accent-blush-400" />
              Som
            </label>
          </div>

          <div aria-live="polite" className="mt-4 min-h-12">
            {error && <p role="alert" className="text-rose-200">{error}</p>}
            {result && <ResultMessage key={spin?.token} prize={result} redemptionId={spin?.redemptionId ?? null} lastNick={savedNick ?? lastNick} onNickSaved={setSavedNick} />}
          </div>
        </section>
      )}
    </div>
  );
}

function PrizeCard({ prize, win }: { prize: PrizeView; win: boolean }) {
  const style = { "--c": prizeColor(prize.kind, prize.amount) } as CSSProperties;
  return (
    <div className={`prize-card ${prize.kind === "nothing" ? "is-nothing" : ""} ${win ? "is-win" : ""}`} style={style}>
      {prize.kind === "boost" ? (
        // eslint-disable-next-line @next/next/no-img-element -- SVG (o next/image não otimiza SVG)
        <img src={BOOST_ICON} alt="" width={128} height={128} className="prize-icon" />
      ) : prize.kind === "rubini" ? (
        // eslint-disable-next-line @next/next/no-img-element -- ícone de 30 px ampliado sem suavizar
        <img src={RUBINI_ICON} alt="" width={30} height={30} className="prize-pixel" />
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M6 18 18 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
      <b>{prizeShort(prize.kind, prize.amount)}</b>
      <small>{prizeCaption(prize.kind)}</small>
    </div>
  );
}

function ResultMessage({
  prize,
  redemptionId,
  lastNick,
  onNickSaved,
}: {
  prize: PrizeView;
  redemptionId: number | null;
  lastNick: string;
  onNickSaved: (nick: string) => void;
}) {
  const color = prizeColor(prize.kind, prize.amount);
  if (prize.kind === "nothing") {
    return <p className="text-lg">Não foi dessa vez: o baú veio vazio.</p>;
  }
  const title = <b style={{ color }}>{prizeTitle(prize.kind, prize.amount)}</b>;
  if (prize.kind === "boost") {
    return (
      <p className="text-lg">
        Você ganhou {title}!
        <span className="block text-sm text-ink-300">
          Ative quando quiser em{" "}
          <Link href="/conta#boosts" className="text-blush-300 underline">
            Minha conta
          </Link>
          : depois de ativado, {prize.amount === 1 ? "sua próxima hora" : `suas próximas ${prize.amount} horas`} de live
          assistida {prize.amount === 1 ? "vale" : "valem"} Kruso Points em dobro.
        </span>
      </p>
    );
  }
  return (
    <div>
      <p className="text-lg">Você ganhou {title}!</p>
      {redemptionId !== null && <NickForm redemptionId={redemptionId} lastNick={lastNick} onSaved={onNickSaved} />}
    </div>
  );
}

/** Nick do char que recebe as Rubini Coins (a streamer só entrega depois dele). */
function NickForm({ redemptionId, lastNick, onSaved }: { redemptionId: number; lastNick: string; onSaved: (nick: string) => void }) {
  const [nick, setNick] = useState(lastNick);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const res = await saveRubiniNickAction(redemptionId, nick);
    setPending(false);
    if (res.ok) {
      setSaved(res.nick);
      onSaved(res.nick);
    } else setError(res.message);
  }

  if (saved) {
    return (
      <p className="mt-1 text-sm text-ink-300">
        Nick salvo: a streamer vai entregar as coins para <b className="text-blush-100">{saved}</b>. Dá para corrigir em{" "}
        <Link href="/conta#resgates" className="text-blush-300 underline">
          Minha conta
        </Link>{" "}
        enquanto não for entregue.
      </p>
    );
  }
  return (
    <form onSubmit={submit} className="mt-2 max-w-xl">
      <label htmlFor={`nick-${redemptionId}`} className="label">
        Nick do char que vai receber as Rubini Coins
      </label>
      <div className="flex gap-2">
        <input
          id={`nick-${redemptionId}`}
          value={nick}
          onChange={(e) => setNick(e.target.value)}
          className="input"
          required
          maxLength={60}
          autoComplete="off"
          autoFocus
        />
        <button className="btn btn-primary" disabled={pending || !nick.trim()}>
          {pending ? "Salvando…" : "Salvar nick"}
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-1 text-sm text-rose-200">{error}</p>
      ) : (
        <p className="mt-1 text-xs text-ink-400">A streamer só entrega depois do nick. Dá para informar depois em Minha conta.</p>
      )}
    </form>
  );
}
