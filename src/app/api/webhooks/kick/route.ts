// Webhook da Kick (configurar em kick.com/settings/developer → app → Enable Webhooks):
//   URL: https://SEU-SITE/api/webhooks/kick
// Cada mensagem no chat conta como presença de quem mandou.
import { CHANNELS } from "@/lib/config";
import { verifyKickWebhook } from "@/lib/platforms/kick";
import { recordChatPresence } from "@/lib/points/presence";

export async function POST(req: Request) {
  const raw = await req.text();
  if (!(await verifyKickWebhook(req.headers, raw))) {
    return new Response("assinatura inválida", { status: 401 });
  }

  let body: { broadcaster?: { channel_slug?: string }; sender?: { user_id?: number | string } };
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("corpo inválido", { status: 400 });
  }

  const fromOurChannel = !body.broadcaster?.channel_slug || body.broadcaster.channel_slug.toLowerCase() === CHANNELS.kick;
  if (req.headers.get("kick-event-type") === "chat.message.sent" && fromOurChannel && body.sender?.user_id != null) {
    await recordChatPresence("kick", [String(body.sender.user_id)]);
  }
  return new Response("ok");
}
