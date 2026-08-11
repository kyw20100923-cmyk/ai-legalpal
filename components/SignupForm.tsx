"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signup } from "@/lib/actions/auth";

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signup, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="text-sm font-medium text-ink">
          이름
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          autoComplete="name"
          className="rounded-md border border-hairline bg-background/40 px-3 py-2.5 text-sm text-ink outline-none focus:border-gold"
        />
        {state?.errors?.name && <p className="text-sm text-red-600">{state.errors.name[0]}</p>}
      </div>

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
        {state?.errors?.email && <p className="text-sm text-red-600">{state.errors.email[0]}</p>}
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
          minLength={8}
          autoComplete="new-password"
          className="rounded-md border border-hairline bg-background/40 px-3 py-2.5 text-sm text-ink outline-none focus:border-gold"
        />
        {state?.errors?.password && (
          <ul className="text-sm text-red-600">
            {state.errors.password.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        )}
      </div>

      {state?.message && <p className="text-sm text-red-600">{state.message}</p>}

      <button
        type="submit"
        disabled={pending}
        className="mt-1 rounded-full bg-navy px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy-soft disabled:opacity-50"
      >
        {pending ? "가입 중..." : "회원가입"}
      </button>

      <p className="text-center text-sm text-ink-soft">
        이미 계정이 있으신가요?{" "}
        <Link href="/login" className="font-medium text-gold hover:underline">
          로그인
        </Link>
      </p>
    </form>
  );
}
