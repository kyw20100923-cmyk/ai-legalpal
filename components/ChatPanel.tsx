"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";
import type { AssistantTurn, ChatMessage } from "@/lib/types/chat";
import { ChatMessageBubble } from "@/components/ChatMessageBubble";

export function ChatPanel({
  initialMessages = [],
  isMember = false,
}: {
  initialMessages?: ChatMessage[];
  isMember?: boolean;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage() {
    const content = input.trim();
    if (!content || loading) return;

    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: "user", content };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.role === "user" ? m.content : m.reply,
          })),
        }),
      });
      const data: AssistantTurn = await res.json();
      setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "assistant", ...data }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          status: "error",
          reply: "잠시 후 다시 시도해주세요.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-[65vh] flex-col rounded-lg border border-hairline bg-surface shadow-sm md:h-[70vh]">
      {!isMember && (
        <div className="border-b border-hairline bg-gold-soft/40 px-4 py-2 text-center text-xs text-ink-soft">
          비회원으로 이용 중이에요. 대화 내용은 저장되지 않아요.
        </div>
      )}
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="flex h-full items-center justify-center text-center text-sm text-ink-soft">
            겪고 있는 상황이든, 법이 궁금한 점이든 편하게 이야기해주세요.
            <br />
            대화하듯 이어서 물어봐도 괜찮아요.
          </div>
        )}
        {messages.map((m) => (
          <ChatMessageBubble key={m.id} message={m} />
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-sm text-ink-soft">
            <Loader2 className="h-4 w-4 animate-spin" />
            생각하고 있어요...
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex items-end gap-2 border-t border-hairline p-3"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          placeholder="메시지를 입력하세요..."
          rows={1}
          className="max-h-32 flex-1 resize-none rounded-md border border-hairline bg-background/40 p-2.5 text-sm text-ink outline-none focus:border-gold"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy text-white transition-colors hover:bg-navy-soft disabled:opacity-40"
          aria-label="보내기"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
