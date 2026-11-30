// Só em desenvolvimento: entra sem OAuth, como viewer ou como streamer de teste.
import { NextResponse, connection, type NextRequest } from "next/server";
import { createSession, safeNext } from "@/lib/auth/session";
import { DEV_TOOLS, SITE_URL } from "@/lib/config";
import { findOrCreateUser } from "@/lib/users";
import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function GET(req: NextRequest) {
  await connection();
  if (!DEV_TOOLS) return new Response("não encontrado", { status: 404 });

  const admin = req.nextUrl.searchParams.get("como") === "streamer";
  const userId = await findOrCreateUser("twitch", {
    platformUserId: admin ? "dev-streamer" : "dev-viewer",
    username: admin ? "streamer_teste" : "viewer_teste",
    displayName: admin ? "Streamer de teste" : "Viewer de teste",
    avatarUrl: null,
  });
  if (admin) {
    const db = await getDb();
    await db.update(schema.users).set({ role: "admin" }).where(eq(schema.users.id, userId));
  }
  await createSession(userId);
  return NextResponse.redirect(new URL(safeNext(req.nextUrl.searchParams.get("next"), admin ? "/painel" : "/conta"), SITE_URL));
}
