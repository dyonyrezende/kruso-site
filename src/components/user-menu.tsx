import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { LiveBalance } from "./live-balance";
import { Avatar } from "./ui";

export async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <Link href="/entrar" className="btn btn-primary py-2">
        Entrar
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-2">
      {user.role === "admin" && (
        <Link href="/painel" className="btn btn-soft py-2 text-sm">
          Painel
        </Link>
      )}
      <Link
        href="/conta"
        className="flex items-center gap-2 rounded-full border border-blush-200/15 bg-ink-850 py-1 pl-1 pr-3 transition hover:border-blush-300/40"
        title="Minha conta"
      >
        <Avatar src={user.avatarUrl} name={user.displayName} size={32} />
        <LiveBalance points={user.points} at={user.readAt} className="text-blush-100" />
      </Link>
    </div>
  );
}
