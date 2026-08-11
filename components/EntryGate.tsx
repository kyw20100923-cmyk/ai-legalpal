import Link from "next/link";
import { continueAsGuest } from "@/lib/actions/guest";

export function EntryGate() {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-5 py-16 text-center sm:px-8">
      <h1 className="font-display text-3xl text-ink">AI 법률 친구</h1>
      <div className="mt-3 h-px w-16 bg-gold" />
      <p className="mt-4 leading-6 text-ink-soft">
        억울한 상황에 처했을 때, 편하게 이야기하고 도움을 받을 수 있어요.
      </p>

      <div className="mt-10 flex w-full flex-col gap-3">
        <Link
          href="/login"
          className="rounded-full bg-navy px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-navy-soft"
        >
          로그인
        </Link>
        <Link
          href="/signup"
          className="rounded-full border border-navy px-4 py-3 text-sm font-medium text-navy transition-colors hover:bg-navy/5"
        >
          회원가입
        </Link>

        <div className="my-2 flex items-center gap-3 text-xs text-ink-soft">
          <div className="h-px flex-1 bg-hairline" />
          또는
          <div className="h-px flex-1 bg-hairline" />
        </div>

        <form action={continueAsGuest}>
          <button
            type="submit"
            className="w-full rounded-full px-4 py-3 text-sm font-medium text-ink-soft transition-colors hover:text-ink hover:underline"
          >
            비회원으로 시작하기
          </button>
        </form>
        <p className="text-xs leading-5 text-ink-soft">
          비회원으로 이용하면 대화 내용이 저장되지 않아요.
          <br />
          로그인하면 다음에 들어왔을 때 이전 대화를 이어서 이야기할 수 있어요.
        </p>
      </div>
    </div>
  );
}
