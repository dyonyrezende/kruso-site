import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { STREAMER_NAME, SUPPORT_URL } from "@/lib/config";
import { Heart } from "./icons";
import { UserMenu } from "./user-menu";

const NAV = [
  { href: "/loja", label: "Lojinha" },
  { href: "/ranking", label: "Ranking" },
  { href: "/extensao", label: "Extensão" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-blush-500/25 bg-ink-950/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5">
          <Image
            src="/camila.jpg"
            alt=""
            width={40}
            height={40}
            className="rounded-full ring-2 ring-blush-500 transition group-hover:rotate-[-6deg]"
            priority
          />
          <span className="font-display text-lg leading-none">
            <span className="block text-xs font-medium text-ink-300">cantinho da</span>
            <span className="font-semibold text-blush-100">{STREAMER_NAME}</span>
          </span>
        </Link>

        {/* Em telas menores, o menu desce para a segunda linha. O apoio fica fora da parte que rola, sempre visível. */}
        <div className="order-last flex w-full items-center gap-2 lg:order-none lg:w-auto lg:gap-4">
          <nav aria-label="Principal" className="flex min-w-0 flex-1 overflow-x-auto sm:gap-1">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="btn btn-ghost px-2 py-2 text-sm sm:px-4">
                {item.label}
              </Link>
            ))}
          </nav>
          <SupportButton />
        </div>

        <div className="ml-auto">
          <Suspense fallback={<div className="h-10 w-32 animate-pulse rounded-full bg-ink-800" />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

function SupportButton() {
  return (
    <a
      href={SUPPORT_URL}
      target="_blank"
      rel="noopener noreferrer"
      title="Apoie a live pelo LivePix (abre em outra aba)"
      className="btn btn-primary btn-support shrink-0 px-3 py-2 text-sm sm:px-4"
    >
      <Heart className="size-4 animate-heartbeat" />
      <span>
        Apoie<span className="max-sm:sr-only"> a live</span>
      </span>
    </a>
  );
}
