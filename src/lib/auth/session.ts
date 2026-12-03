import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { randomToken, sha256 } from "@/lib/crypto";
import { getDb, schema } from "@/lib/db";

const COOKIE = "ck_session";
const MAX_AGE_S = 60 * 60 * 24 * 30; // 30 dias

export type CurrentUser = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  role: "viewer" | "admin";
  points: number;
  /** Hora em que os dados foram lidos (ms): entre dois saldos, o mais recente vale. */
  readAt: number;
};

export async function createSession(userId: string) {
  const db = await getDb();
  const token = randomToken();
  await db.insert(schema.sessions).values({
    id: sha256(token),
    userId,
    expiresAt: new Date(Date.now() + MAX_AGE_S * 1000),
  });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_S,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.delete(schema.sessions).where(eq(schema.sessions.id, sha256(token)));
  }
  jar.delete(COOKIE);
}

/** Usuário logado (ou null). Lê o cookie: use dentro de <Suspense>, em Server Actions ou Route Handlers. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  await connection(); // a validade da sessão depende da hora atual: só na hora do pedido
  const db = await getDb();
  const readAt = Date.now();
  const [row] = await db
    .select({
      id: schema.users.id,
      displayName: schema.users.displayName,
      avatarUrl: schema.users.avatarUrl,
      role: schema.users.role,
      points: schema.users.points,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, sha256(token)), gt(schema.sessions.expiresAt, new Date())));
  return row ? { ...row, readAt } : null;
});

export async function requireUser(next = "/conta"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser("/painel");
  if (user.role !== "admin") redirect("/");
  return user;
}

/** Só aceita caminhos internos (evita redirecionar para outro site). */
export function safeNext(value: string | null | undefined, fallback = "/conta"): string {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : fallback;
}
