// Nomes, cores e ícones dos prêmios dos baús. Sem acesso ao banco: serve também para componentes do navegador.

export type PrizeKind = "nothing" | "boost" | "rubini";
export type PrizeView = { id: number; kind: PrizeKind; amount: number; chance: number };
export type ChestView = { id: string; name: string; imageUrl: string; cost: number; prizes: PrizeView[] };

/** As chances são guardadas em décimos de ponto percentual: as de um baú somam CHANCE_TOTAL (100%). */
export const CHANCE_TOTAL = 1000;

export const BOOST_ICON = "/assets/kruso-boost.svg";
export const RUBINI_ICON = "/assets/resgates.png";

const hours = (n: number) => `${n} ${n === 1 ? "hora" : "horas"}`;

/** "1 hora de Kruso Points Boost", "50 Rubini Coins", "Nada". */
export function prizeTitle(kind: PrizeKind, amount: number): string {
  if (kind === "boost") return `${hours(amount)} de Kruso Points Boost`;
  if (kind === "rubini") return `${amount.toLocaleString("pt-BR")} Rubini Coins`;
  return "Nada";
}

/** Texto grande do card do carrossel: "1 h", "50", "Nada". */
export function prizeShort(kind: PrizeKind, amount: number): string {
  if (kind === "boost") return `${amount} h`;
  if (kind === "rubini") return amount.toLocaleString("pt-BR");
  return "Nada";
}

/** Legenda do card do carrossel. */
export function prizeCaption(kind: PrizeKind): string {
  if (kind === "boost") return "Boost 2x";
  if (kind === "rubini") return "Rubini Coins";
  return "sem prêmio";
}

/** Cor de raridade pelo valor do prêmio (como nas caixas de CS): cinza, azul, roxo, rosa, laranja e dourado. */
export function prizeColor(kind: PrizeKind, amount: number): string {
  if (kind === "boost") {
    if (amount >= 10) return "#ffc93d";
    if (amount >= 7) return "#ff6a3d";
    if (amount >= 5) return "#f23d93";
    if (amount >= 2) return "#9b5cff";
    return "#4b8bff";
  }
  if (kind === "rubini") {
    if (amount >= 200) return "#ffc93d";
    if (amount >= 100) return "#ff6a3d";
    if (amount >= 50) return "#f23d93";
    return "#9b5cff";
  }
  return "#7a7180";
}

/** 555 → "55,5%"; 1000 → "100%". */
export function formatChance(chance: number): string {
  return `${(chance / 10).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
}

/** "55,5" ou "55.5" (porcentagem digitada no painel) → 555. Vazio ou inválido → null. */
export function parseChance(value: string): number | null {
  const s = value.trim().replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 10) : null;
}
