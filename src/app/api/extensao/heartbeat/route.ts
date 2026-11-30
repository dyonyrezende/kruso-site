// Sinal da extensão: "estou com a live aberta nestas plataformas". Conta como presença no minuto.
// Só vale para plataformas que estão ao vivo agora.
import { eq } from "drizzle-orm";
import { isPlatform } from "@/lib/config";
import { getDb, schema } from "@/lib/db";
import { userFromExtensionRequest } from "@/lib/extension";
import { recordExtensionPresence } from "@/lib/points/presence";

export async function POST(req: Request) {
  const user = await userFromExtensionRequest(req);
  if (!user) return Response.json({ error: "token inválido" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const asked = Array.isArray(body?.platforms) ? body.platforms.filter(isPlatform) : [];

  const db = await getDb();
  const live = await db.select({ platform: schema.liveStatus.platform }).from(schema.liveStatus).where(eq(schema.liveStatus.isLive, true));
  const counted = asked.filter((p: string) => live.some((l) => l.platform === p));
  if (counted.length) await recordExtensionPresence(user.id, counted);

  return Response.json({ ok: true, counted, points: user.points, displayName: user.displayName });
}
