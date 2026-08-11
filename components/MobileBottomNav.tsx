"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, UserRound } from "lucide-react";
import type { Session } from "next-auth";
import { NAV_ITEMS } from "@/lib/nav";
import { logout } from "@/lib/actions/auth";

export function MobileBottomNav({ session }: { session: Session | null }) {
  const pathname = usePathname();
  const accountActive = pathname.startsWith("/login") || pathname.startsWith("/signup");

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 flex items-stretch border-t border-hairline bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      aria-label="주요 메뉴"
    >
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-xs ${
              active ? "text-gold" : "text-ink-soft"
            }`}
            aria-current={active ? "page" : undefined}
          >
            <Icon className="h-5 w-5" strokeWidth={active ? 2 : 1.75} />
            {label}
          </Link>
        );
      })}

      {session?.user ? (
        <form action={logout} className="flex flex-1">
          <button
            type="submit"
            className="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs text-ink-soft"
          >
            <LogOut className="h-5 w-5" strokeWidth={1.75} />
            로그아웃
          </button>
        </form>
      ) : (
        <Link
          href="/login"
          className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-xs ${
            accountActive ? "text-gold" : "text-ink-soft"
          }`}
          aria-current={accountActive ? "page" : undefined}
        >
          <UserRound className="h-5 w-5" strokeWidth={accountActive ? 2 : 1.75} />
          로그인
        </Link>
      )}
    </nav>
  );
}
