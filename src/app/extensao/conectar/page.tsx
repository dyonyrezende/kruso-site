// Tela aberta pela extensão (chrome.identity.launchWebAuthFlow) para conectar a extensão à conta do site.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar, Flash, Skeleton, param } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth/session";
import { isAllowedRedirect } from "@/lib/extension";
import { authorizeExtensionAction } from "./actions";

export const metadata: Metadata = { title: "Conectar a extensão", robots: { index: false } };

export default function ConectarExtensaoPage({ searchParams }: PageProps<"/extensao/conectar">) {
  return (
    <div className="mx-auto max-w-md">
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Authorize searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Authorize({ searchParams }: { searchParams: PageProps<"/extensao/conectar">["searchParams"] }) {
  const sp = await searchParams;
  const redirectUri = param(sp, "redirect_uri") ?? "";
  const state = param(sp, "state") ?? "";

  if (!isAllowedRedirect(redirectUri)) {
    return <Flash erro="extensao_invalida" />;
  }

  const user = await getCurrentUser();
  const here = `/extensao/conectar?redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(state)}`;

  return (
    <div className="card space-y-5 p-7 text-center">
      <span className="text-5xl">🔔</span>
      <h1 className="text-3xl font-semibold">Conectar a extensão</h1>
      <p className="text-ink-300">
        A extensão <b className="text-blush-100">Alerta de Live</b> quer avisar o site quando a live estiver tocando no seu
        navegador, para somar seus Kruso Points mesmo sem falar no chat.
      </p>
      {user ? (
        <>
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-ink-950/40 p-3">
            <Avatar src={user.avatarUrl} name={user.displayName} size={32} />
            <span className="font-semibold">{user.displayName}</span>
          </div>
          <ul className="space-y-1 text-left text-sm text-ink-300">
            <li>✔ Uma vez por minuto, ela envia só quais plataformas estão com a live tocando. Pausada não conta.</li>
            <li>✔ Nas abas da live, ela só confere se o vídeo está tocando. Não lê o que você digita nem outras páginas.</li>
            <li>✔ Dá para desconectar a qualquer momento, na extensão ou na sua conta.</li>
          </ul>
          <form action={authorizeExtensionAction}>
            <input type="hidden" name="redirect_uri" value={redirectUri} />
            <input type="hidden" name="state" value={state} />
            <button className="btn btn-primary w-full py-3 text-base">Autorizar</button>
          </form>
        </>
      ) : (
        <Link href={`/entrar?next=${encodeURIComponent(here)}`} className="btn btn-primary w-full py-3 text-base">
          Entrar para continuar
        </Link>
      )}
    </div>
  );
}
