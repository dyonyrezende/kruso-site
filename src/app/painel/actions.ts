"use server";

import { eq, sql } from "drizzle-orm";
import { finish } from "@/lib/actions";
import { requireAdmin } from "@/lib/auth/session";
import { parseChance } from "@/lib/chest-prizes";
import { ChestError, saveChest } from "@/lib/chests";
import { DEV_TOOLS, PLATFORMS, isPlatform } from "@/lib/config";
import { getDb, schema } from "@/lib/db";
import { removeBroadcasterConnection } from "@/lib/platforms/broadcaster";
import { floorToMinute, runTick } from "@/lib/points/engine";
import { recordExtensionPresence } from "@/lib/points/presence";
import { updateSettings } from "@/lib/points/settings";
import { StoreError, adjustPoints, markDelivered, refundRedemption } from "@/lib/store";

function intOrNull(value: FormDataEntryValue | null): number | null {
  const s = String(value ?? "").trim();
  if (!s) return null;
  const n = Math.round(Number(s));
  return Number.isFinite(n) ? n : null;
}

function fail(message: string): never {
  finish(`/painel?erro=falha&detalhe=${encodeURIComponent(message)}`);
}

/* --------------------------------- Itens --------------------------------- */

export async function saveItemAction(formData: FormData) {
  await requireAdmin();
  const id = intOrNull(formData.get("id"));
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const cost = intOrNull(formData.get("cost"));
  if (!name) fail("Dê um nome para o item.");
  if (cost === null || cost < 1) fail("O custo precisa ser um número maior que zero.");

  // Imagem: arquivo do próprio site ("/assets/...") ou endereço https. Vazio = usa o emoji.
  const imageUrl = String(formData.get("imageUrl") ?? "").trim().slice(0, 500);
  const localImage = imageUrl.startsWith("/") && !imageUrl.startsWith("//");
  if (imageUrl && !localImage && !/^https:\/\/[^\s"'<>]+$/i.test(imageUrl)) {
    fail("A imagem precisa ser um arquivo do site (ex: /assets/resgates.png) ou um endereço https://.");
  }

  const stock = intOrNull(formData.get("stock"));
  const perUserLimit = intOrNull(formData.get("perUserLimit"));
  const values = {
    name,
    cost,
    description: String(formData.get("description") ?? "").trim().slice(0, 300),
    emoji: String(formData.get("emoji") ?? "").trim().slice(0, 8) || "🎁",
    imageUrl: imageUrl || null,
    stock: stock === null ? null : Math.max(0, stock),
    perUserLimit: perUserLimit === null ? null : Math.max(1, perUserLimit),
    inputLabel: String(formData.get("inputLabel") ?? "").trim().slice(0, 80) || null,
    sortOrder: intOrNull(formData.get("sortOrder")) ?? 0,
    active: formData.get("active") === "on",
  };

  const db = await getDb();
  if (id) await db.update(schema.storeItems).set(values).where(eq(schema.storeItems.id, id));
  else await db.insert(schema.storeItems).values(values);
  finish("/painel?ok=salvo#itens");
}

export async function deleteItemAction(formData: FormData) {
  await requireAdmin();
  const id = intOrNull(formData.get("id"));
  if (!id) return;
  const db = await getDb();
  await db.delete(schema.storeItems).where(eq(schema.storeItems.id, id));
  finish("/painel?ok=salvo#itens");
}

/* ---------------------------------- Baús ---------------------------------- */

export async function saveChestAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const cost = intOrNull(formData.get("cost"));
  if (cost === null || cost < 0) fail("O preço do baú precisa ser um número (0 ou mais).");
  const chances = new Map<number, number>();
  for (const [key, value] of formData.entries()) {
    const match = /^chance-(\d+)$/.exec(key);
    if (!match) continue;
    const chance = parseChance(String(value));
    if (chance === null) fail("Preencha a chance de todos os prêmios (pode ser 0).");
    chances.set(Number(match[1]), chance);
  }
  try {
    await saveChest(id, { cost, active: formData.get("active") === "on", chances });
  } catch (err) {
    if (err instanceof ChestError) fail(err.message);
    throw err;
  }
  finish("/painel?ok=salvo#baus");
}

/* -------------------------------- Resgates -------------------------------- */

export async function deliverAction(formData: FormData) {
  await requireAdmin();
  const id = intOrNull(formData.get("id"));
  if (id) await markDelivered(id);
  finish("/painel#resgates");
}

export async function refundAction(formData: FormData) {
  await requireAdmin();
  const id = intOrNull(formData.get("id"));
  if (id) await refundRedemption(id);
  finish("/painel#resgates");
}

/* ----------------------------- Configurações ----------------------------- */

export async function saveSettingsAction(formData: FormData) {
  await requireAdmin();
  const pointsPerMinute = intOrNull(formData.get("pointsPerMinute"));
  const chatWindowMinutes = intOrNull(formData.get("chatWindowMinutes"));
  if (pointsPerMinute === null || pointsPerMinute < 0 || pointsPerMinute > 1000) fail("Kruso Points por minuto: de 0 a 1000.");
  if (chatWindowMinutes === null || chatWindowMinutes < 1 || chatWindowMinutes > 60) fail("Janela do chat: de 1 a 60 minutos.");
  await updateSettings({ pointsPerMinute, chatWindowMinutes });
  finish("/painel?ok=salvo#configuracoes");
}

export async function adjustPointsAction(formData: FormData) {
  await requireAdmin();
  const userId = String(formData.get("userId") ?? "");
  const amount = intOrNull(formData.get("amount"));
  if (!userId || !amount) fail("Escolha a pessoa e a quantidade de Kruso Points.");
  try {
    await adjustPoints(userId, amount, String(formData.get("reason") ?? "").trim().slice(0, 120));
  } catch (err) {
    if (err instanceof StoreError) fail(err.message);
    throw err;
  }
  finish("/painel?ok=salvo#ajuste");
}

export async function disconnectChannelAction(formData: FormData) {
  await requireAdmin();
  const platform = formData.get("platform");
  if (isPlatform(platform)) await removeBroadcasterConnection(platform);
  finish("/painel?ok=canal_desconectado");
}

/* ------------------------- Testes (desenvolvimento) ------------------------- */

export async function devToggleLiveAction() {
  await requireAdmin();
  if (!DEV_TOOLS) return;
  const db = await getDb();
  await updateSettings({});
  await db.update(schema.settings).set({ simulateLive: sql`not ${schema.settings.simulateLive}` }).where(eq(schema.settings.id, 1));
  finish("/painel#testes");
}

/** Simula 10 minutos de live com quem está logado assistindo (marca presença via "extensão"). */
export async function devSimulateMinutesAction() {
  const admin = await requireAdmin();
  if (!DEV_TOOLS) return;
  await updateSettings({ simulateLive: true });
  const db = await getDb();
  const [last] = await db.select({ minute: schema.ticks.minute }).from(schema.ticks).orderBy(sql`${schema.ticks.minute} desc`).limit(1);
  const base = Math.max(floorToMinute(new Date()).getTime(), last ? last.minute.getTime() : 0);
  for (let i = 1; i <= 10; i++) {
    const minute = new Date(base + i * 60_000);
    await recordExtensionPresence(admin.id, [...PLATFORMS], minute);
    await runTick(minute);
  }
  finish("/painel?ok=salvo#testes");
}

export async function devSeedItemsAction() {
  await requireAdmin();
  if (!DEV_TOOLS) return;
  const db = await getDb();
  await db.insert(schema.storeItems).values([
    { emoji: "💌", name: "Recadinho na live", description: "Sua mensagem lida em voz alta na próxima live.", cost: 300, sortOrder: 1 },
    { emoji: "🎵", name: "Escolher a música", description: "Você escolhe a próxima música da playlist.", cost: 500, sortOrder: 2, inputLabel: "Nome da música" },
    { emoji: "🎮", name: "Jogar junto", description: "Uma partida com a streamer.", cost: 3000, sortOrder: 3, perUserLimit: 1, inputLabel: "Seu nick no jogo" },
    { emoji: "🎨", name: "Desenho do seu avatar", description: "Uma arte fofinha do seu avatar.", cost: 8000, sortOrder: 4, stock: 3, inputLabel: "Link da sua foto de perfil" },
  ]);
  finish("/painel?ok=salvo#itens");
}
