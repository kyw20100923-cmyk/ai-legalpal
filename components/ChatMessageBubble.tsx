import type { ChatMessage } from "@/lib/types/chat";
import { LawCitationCard } from "@/components/LawCitationCard";
import { CounselingOrgList } from "@/components/CounselingOrgList";

export function ChatMessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl bg-navy px-4 py-2.5 text-sm leading-6 text-white">
          {message.content}
        </div>
      </div>
    );
  }

  const isNotice = message.status === "needs_more_detail" || message.status === "off_topic" || message.status === "error" || message.status === "no_reference_found";

  return (
    <div className="flex justify-start">
      <div className="max-w-[90%] space-y-3">
        <div
          className={`rounded-2xl px-4 py-2.5 text-sm leading-6 text-ink ${
            isNotice ? "bg-gold-soft/50" : "bg-background"
          }`}
        >
          {message.category && (
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-gold">
              {message.category.nameKo}
            </p>
          )}
          {message.reply}
        </div>

        {!!message.copingSteps?.length && (
          <ol className="space-y-2">
            {message.copingSteps.map((step, i) => (
              <li
                key={i}
                className="flex gap-2 rounded-lg border border-hairline bg-surface p-3 text-sm shadow-sm"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy text-[11px] font-bold text-white">
                  {i + 1}
                </span>
                <span className="text-ink">{step}</span>
              </li>
            ))}
          </ol>
        )}

        {!!message.lawReferences?.length && (
          <div className="space-y-2">
            {message.lawReferences.map((ref) => (
              <LawCitationCard key={ref.id} reference={ref} />
            ))}
          </div>
        )}

        {!!message.counselingOrgs?.length && <CounselingOrgList orgs={message.counselingOrgs} />}
      </div>
    </div>
  );
}
