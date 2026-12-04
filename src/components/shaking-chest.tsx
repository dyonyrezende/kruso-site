"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Chacoalhada: sacode para os lados com um pulinho e vai perdendo força. Ângulos em graus, multiplicados por `k`. */
function rattle(k: number): Keyframe[] {
  const steps: [number, number, number][] = [
    // [offset, subida em px, ângulo]
    [0.12, -3, -5],
    [0.24, -4, 5],
    [0.36, -3, -4],
    [0.48, -2, 3],
    [0.6, -1, -2],
    [0.72, 0, 1],
  ];
  return [
    { transform: "translateY(0) rotate(0deg)" },
    ...steps.map(([offset, y, deg]) => ({ offset, transform: `translateY(${y}px) rotate(${(deg * k).toFixed(2)}deg)` })),
    { transform: "translateY(0) rotate(0deg)" },
  ];
}

/**
 * Baú do banner que chacoalha de vez em quando, apoiado na base. Cada um sorteia o próprio intervalo (1,8 a 6 s),
 * a força e a duração: a ordem muda sempre e às vezes dois chacoalham juntos. Parado com "reduzir movimento".
 */
export function ShakingChest({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setTimeout>;
    const next = (wait: number) => {
      timer = setTimeout(() => {
        el.animate(rattle(0.75 + Math.random() * 0.35), { duration: 800 + Math.random() * 400, easing: "ease-in-out" });
        next(1800 + Math.random() * 4200);
      }, wait);
    };
    next(300 + Math.random() * 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div ref={ref} className="origin-bottom">
      {children}
    </div>
  );
}
