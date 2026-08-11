import { cookies } from "next/headers";
import { auth } from "@/auth";
import { getCategories, getRecentConsultations } from "@/lib/db/queries";
import { GUEST_COOKIE } from "@/lib/guestCookie";
import { CategoryGrid } from "@/components/CategoryGrid";
import { ChatPanel } from "@/components/ChatPanel";
import { EntryGate } from "@/components/EntryGate";
import type { AssistantTurn, ChatMessage } from "@/lib/types/chat";

export default async function Home() {
  const session = await auth();
  const cookieStore = await cookies();
  const isGuest = cookieStore.get(GUEST_COOKIE)?.value === "1";

  if (!session && !isGuest) {
    return <EntryGate />;
  }

  const categories = await getCategories();

  const consultationRows = session?.user
    ? await getRecentConsultations(session.user.id)
    : [];
  const initialMessages: ChatMessage[] = consultationRows.flatMap((row) => [
    { id: `${row.id}-user`, role: "user" as const, content: row.inputText },
    {
      id: `${row.id}-assistant`,
      role: "assistant" as const,
      ...(row.aiResponseJson as AssistantTurn),
    },
  ]);

  return (
    <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
      <h1 className="font-display text-3xl text-ink">AI 법률 친구와 이야기해보세요</h1>
      <div className="mt-3 h-px w-16 bg-gold" />
      <p className="mt-4 leading-6 text-ink-soft">
        겪고 있는 상황이든, 그냥 법이 궁금한 점이든 편하게 이야기하면 대화하듯 계속 물어보고 답을 들을 수 있어요.
      </p>

      <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-start">
        <div className="md:w-3/5">
          <ChatPanel initialMessages={initialMessages} isMember={!!session} />
        </div>

        <div className="md:w-2/5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gold">
            카테고리로 찾아보기
          </h2>
          <div className="mt-3">
            <CategoryGrid categories={categories} />
          </div>
        </div>
      </div>
    </div>
  );
}
