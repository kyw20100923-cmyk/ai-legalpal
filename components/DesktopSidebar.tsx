"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Scale } from "lucide-react";
import { NAV_ITEMS } from "@/lib/nav";

export function DesktopSidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-navy md:flex">
      <Link href="/" className="flex items-center gap-2.5 px-7 py-8">
        <Scale className="h-6 w-6 text-gold-soft" strokeWidth={1.5} />
        <span className="font-display text-lg tracking-wide text-white">
          AI 법률 친구
        </span>
      </Link>
      <div className="mx-7 h-px bg-white/10" />
      <nav className="flex flex-col gap-1 px-4 pt-4" aria-label="주요 메뉴">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-white/10 text-gold-soft"
                  : "text-white/70 hover:bg-white/5 hover:text-white"
              }`}
              aria-current={active ? "page" : undefined}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
