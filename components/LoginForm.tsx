"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/lib/actions/auth";

export function LoginForm() {
  const [error, formAction, pending] = useActionState(login, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-medium text-ink">
          이메일
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="rounded-md border border-hairline bg-background/40 px-3 py-2.5 text-sm text-ink outline-none focus:border-gold"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-medium text-ink">
          비밀번호
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="rounded-md border border-hairline bg-background/40 px-3 py-2.5 text-sm text-ink outline-none focus:border-gold"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="mt-1 rounded-full bg-navy px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy-soft disabled:opacity-50"
      >
        {pending ? "로그인 중..." : "로그인"}
      </button>

      <p className="text-center text-sm text-ink-soft">
        아직 계정이 없으신가요?{" "}
        <Link href="/signup" className="font-medium text-gold hover:underline">
          회원가입
        </Link>
      </p>
    </form>
  );
}
