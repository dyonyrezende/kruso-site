// Textos que citam as plataformas em uso (config.ts): "na Twitch ou na Kick", "as duas"...
// Assim, ligar ou desligar uma plataforma não exige reescrever as páginas.
import { PLATFORMS, PLATFORM_INFO, type Platform } from "@/lib/config";

/** Como cada nome aparece na lista, conforme o gênero da plataforma (a Twitch, o YouTube). */
const FORMS = {
  nome: { a: "", o: "" },
  artigo: { a: "a ", o: "o " },
  em: { a: "na ", o: "no " },
  de: { a: "da ", o: "do " },
  por: { a: "pela ", o: "pelo " },
  para: { a: "à ", o: "ao " },
} as const;

/** platformList("em", "ou") → "na Twitch ou na Kick". */
export function platformList(
  form: keyof typeof FORMS,
  conjunction: "e" | "ou" | "nem",
  platforms: readonly Platform[] = PLATFORMS,
): string {
  const names = platforms.map((p) => FORMS[form][PLATFORM_INFO[p].article] + PLATFORM_INFO[p].name);
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} ${conjunction} ${names[names.length - 1]}`;
}

/** Plataformas que não informam quem assiste: a presença vem das mensagens do chat (e da extensão). */
export const CHAT_PLATFORMS: readonly Platform[] = PLATFORMS.filter((p) => p !== "twitch");

/** "duas" ou "três", para textos como "as horas das duas somam juntas". */
export const PLATFORM_COUNT = ["nenhuma", "uma", "duas", "três"][PLATFORMS.length];
