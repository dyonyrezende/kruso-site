// Saldo de quem está logado, para a página atualizar sem recarregar (components/live-balance.tsx).
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";

export async function GET() {
  await connection();
  const user = await getCurrentUser();
  const headers = { "Cache-Control": "no-store" };
  if (!user) return Response.json({ error: "não está logado" }, { status: 401, headers });
  return Response.json({ points: user.points, at: user.readAt }, { headers });
}
