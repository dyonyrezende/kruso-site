import Image from "next/image";
import type { CSSProperties } from "react";
import { STREAMER_NAME } from "@/lib/config";
import { Sparkle } from "./icons";
import { ShakingChest } from "./shaking-chest";

/**
 * Arte do banner principal: a foto da streamer no alto e os 4 baús empilhados na frente, como um tesouro,
 * com moedas K e o ícone do Kruso Points Boost flutuando. Posições em % do quadro (quadrado), para escalar junto.
 */
// delay: início do sobe e desce. A chacoalhada é sorteada no navegador (ShakingChest).
const CHESTS = [
  // atrás, nas laterais
  { src: "/assets/caixas/prata.png", left: -3, top: 53, width: 37, rotate: -10, z: 10, delay: 0 },
  { src: "/assets/caixas/azul.png", left: 66, top: 53, width: 37, rotate: 10, z: 10, delay: 1.2 },
  // na frente, maiores
  { src: "/assets/caixas/vermelha.png", left: 13, top: 60, width: 42, rotate: -5, z: 20, delay: 0.6 },
  { src: "/assets/caixas/diamante.png", left: 45, top: 61, width: 44, rotate: 5, z: 30, delay: 1.8 },
];

const FLOATERS = [
  { src: "/assets/moeda-k.svg", left: 3, top: 16, width: 13, delay: 0.4 },
  { src: "/assets/kruso-boost.svg", left: 81, top: 20, width: 16, delay: 1.4 },
  { src: "/assets/moeda-k.svg", left: 87, top: 42, width: 9, delay: 2.2 },
  { src: "/assets/moeda-k.svg", left: 5, top: 41, width: 8, delay: 3 },
];

const pos = (left: number, top: number, width: number): CSSProperties => ({ left: `${left}%`, top: `${top}%`, width: `${width}%` });

export function HeroArt() {
  return (
    // isolate: as camadas (z-index) da arte ficam só aqui dentro, para nada passar por cima do menu fixo ao rolar.
    <div className="relative isolate mx-auto aspect-square w-[min(27rem,88vw)]" aria-hidden="true">
      {/* brilho atrás da foto e "chão" de luz embaixo dos baús */}
      <div className="absolute inset-[6%] -z-10 rounded-full bg-blush-500/35 blur-3xl" />
      <div className="absolute bottom-[3%] left-[8%] right-[8%] -z-10 h-[16%] rounded-[50%] bg-blush-500/35 blur-2xl" />

      {/* A parte de baixo do círculo fica escondida atrás dos baús. */}
      <div className="absolute left-1/2 top-[13%] w-[60%] -translate-x-1/2">
        <div className="animate-float rounded-full bg-linear-to-br from-blush-300 via-blush-500 to-blush-700 p-1.5 shadow-[0_30px_80px_-20px_rgb(219_26_120/.85)]">
          <Image
            src="/camila.jpg"
            alt={STREAMER_NAME}
            width={320}
            height={320}
            priority
            sizes="(min-width: 768px) 260px, 55vw"
            className="aspect-square h-auto w-full rounded-full bg-ink-900"
          />
        </div>
      </div>

      {CHESTS.map((c) => (
        <div key={c.src} className="absolute" style={{ ...pos(c.left, c.top, c.width), zIndex: c.z, rotate: `${c.rotate}deg` }}>
          {/* chacoalha de vez em quando, apoiado na base; a imagem dentro sobe e desce */}
          <ShakingChest>
            <Image
              src={c.src}
              alt=""
              width={402}
              height={284}
              sizes="(min-width: 768px) 190px, 40vw"
              className="animate-bob h-auto w-full drop-shadow-[0_14px_18px_rgb(12_0_8/.65)]"
              style={{ animationDelay: `${c.delay}s` }}
            />
          </ShakingChest>
        </div>
      ))}

      {FLOATERS.map((f, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- SVG (o next/image não otimiza SVG)
        <img
          key={i}
          src={f.src}
          alt=""
          width={64}
          height={64}
          className="animate-sway absolute z-40 h-auto drop-shadow-[0_8px_12px_rgb(12_0_8/.5)]"
          style={{ ...pos(f.left, f.top, f.width), animationDelay: `${f.delay}s` }}
        />
      ))}

      <Sparkle className="absolute left-[22%] top-[10%] z-40 size-[7%] text-blush-200" />
      <Sparkle className="absolute right-[20%] top-[50%] z-40 size-[5%] text-blush-300" />
    </div>
  );
}
