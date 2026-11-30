// Conta conectada à extensão.
//  GET: nome, foto e Kruso Points, para mostrar no popup;
//  DELETE: a extensão desconectou (o token deixa de valer).
import { connection } from "next/server";
import { revokeExtensionRequestToken, userFromExtensionRequest } from "@/lib/extension";

export async function GET(req: Request) {
  await connection();
  const user = await userFromExtensionRequest(req);
  if (!user) return Response.json({ error: "token inválido" }, { status: 401 });
  return Response.json({ displayName: user.displayName, avatarUrl: user.avatarUrl, points: user.points });
}

export async function DELETE(req: Request) {
  await connection();
  const removed = await revokeExtensionRequestToken(req);
  if (!removed) return Response.json({ error: "token inválido" }, { status: 401 });
  return new Response(null, { status: 204 });
}
