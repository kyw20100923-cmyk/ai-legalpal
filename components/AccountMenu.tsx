"use client";

import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";
import type { Session } from "next-auth";
import { logout } from "@/lib/actions/auth";

export function AccountMenu({ session }: { session: Session | null }) {
  if (session?.user) {
    return (
      <div className="flex items-center gap-2 rounded-full border border-hairline bg-surface px-3 py-1.5 shadow-sm">
        <UserRound className="h-4 w-4 text-ink-soft" strokeWidth={1.75} />
        <span className="max-w-[10rem] truncate text-sm text-ink">
          {session.user.name ?? session.user.email}
        </span>
        <form action={logout}>
          <button
            type="submit"
            className="flex items-center gap-1 rounded-full px-2 py-1 text-xs text-ink-soft transition-colors hover:bg-background hover:text-ink"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            로그아웃
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href="/login"
        className="rounded-full px-3 py-1.5 text-sm font-medium text-ink-soft transition-colors hover:text-ink"
      >
        로그인
      </Link>
      <Link
        href="/signup"
        className="rounded-full bg-navy px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-navy-soft"
      >
        회원가입
      </Link>
    </div>
  );
}
