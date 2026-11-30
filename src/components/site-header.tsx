import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { STREAMER_NAME } from "@/lib/config";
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

        <nav aria-label="Principal" className="order-last flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="btn btn-ghost px-4 py-2 text-sm">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto">
          <Suspense fallback={<div className="h-10 w-32 animate-pulse rounded-full bg-ink-800" />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
