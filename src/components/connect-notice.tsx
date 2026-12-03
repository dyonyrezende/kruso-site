import type { ReactNode } from "react";
import type { Platform } from "@/lib/config";
import { platformList } from "@/lib/platform-text";
import { Lock } from "./icons";

// O hífen de "e‑mail" é o que não quebra linha.
const ITEMS = [
  "Usa só seu ID, seu nome e sua foto de perfil.",
  "Nunca vê sua senha e não guarda seu e‑mail.",
  "Não pode postar, seguir, assinar nem mudar nada na sua conta.",
];

/** O que acontece ao conectar uma plataforma, para quem estranhar a tela de autorização dela. */
export function ConnectNotice({ platforms, children, className = "" }: { platforms?: readonly Platform[]; children?: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-blush-500/30 bg-blush-500/10 p-4 text-sm text-ink-300 ${className}`}>
      <p className="flex items-center gap-2 font-bold text-blush-100">
        <Lock className="size-4 shrink-0 text-blush-400" />O site não controla sua conta
      </p>
      <p className="mt-1">
        Ao continuar, {platformList("artigo", "ou", platforms)} vai pedir sua autorização na própria página. Com ela, o site:
      </p>
      <ul className="mt-2 space-y-1">
        {ITEMS.map((text) => (
          <li key={text} className="flex gap-2">
            <span aria-hidden="true" className="font-bold text-blush-400">✓</span>
            {text}
          </li>
        ))}
      </ul>
      {children && <p className="mt-2">{children}</p>}
    </div>
  );
}
