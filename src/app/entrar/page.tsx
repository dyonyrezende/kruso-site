import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ConnectNotice } from "@/components/connect-notice";
import { PlatformIcon } from "@/components/icons";
import { Flash, PageHeader, Skeleton, param } from "@/components/ui";
import { getCurrentUser, safeNext } from "@/lib/auth/session";
import { DEV_TOOLS, PLATFORMS, PLATFORM_INFO } from "@/lib/config";

export const metadata: Metadata = { title: "Entrar" };

export default function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader eyebrow="bem-vindo(a)!" title="Entrar no cantinho">
        Use a conta da plataforma onde você mais assiste. Depois dá para conectar mais contas na sua página.
      </PageHeader>
      <Suspense fallback={<Skeleton className="h-72" />}>
        <LoginOptions searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LoginOptions({ searchParams }: { searchParams: PageProps<"/entrar">["searchParams"] }) {
  const sp = await searchParams;
  const next = safeNext(param(sp, "next"));
  if (await getCurrentUser()) redirect(next);

  return (
    <div className="card space-y-3 p-6">
      <Flash erro={param(sp, "erro")} detalhe={param(sp, "detalhe")} />
      <ConnectNotice className="mb-5">Dá para desconectar ou excluir sua conta quando quiser, em Minha conta.</ConnectNotice>
      {PLATFORMS.map((p) => (
        <a
          key={p}
          href={`/api/auth/${p}?intent=login&next=${encodeURIComponent(next)}`}
          className="btn w-full justify-start gap-3 border border-blush-200/15 bg-ink-900 px-5 py-3.5 text-base text-blush-50 hover:border-blush-300/40"
        >
          <span className="grid size-8 place-items-center rounded-full bg-ink-800" style={{ color: PLATFORM_INFO[p].accent }}>
            <PlatformIcon platform={p} className="size-4" />
          </span>
          Entrar com {PLATFORM_INFO[p].name}
        </a>
      ))}
      <p className="pt-2 text-center text-sm text-ink-400">
        Ao entrar, você concorda com os <Link href="/termos" className="underline">termos de uso</Link> e a{" "}
        <Link href="/privacidade" className="underline">política de privacidade</Link>.
      </p>

      {DEV_TOOLS && (
        <div className="mt-4 rounded-2xl border border-dashed border-amber-300/30 p-4">
          <p className="mb-3 text-sm font-bold text-amber-200">Modo de desenvolvimento</p>
          <div className="flex flex-wrap gap-2">
            <a href={`/api/dev/entrar?como=viewer&next=${encodeURIComponent(next)}`} className="btn btn-soft text-sm">
              Entrar como viewer de teste
            </a>
            <a href="/api/dev/entrar?como=streamer" className="btn btn-soft text-sm">
              Entrar como streamer de teste
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
