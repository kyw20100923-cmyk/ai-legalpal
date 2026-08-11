import { ExternalLink } from "lucide-react";
import type { LawReferenceView } from "@/lib/db/queries";

export function LawCitationCard({ reference }: { reference: LawReferenceView }) {
  return (
    <div className="rounded-lg border border-hairline bg-surface p-5 shadow-sm">
      <p className="font-display text-sm text-ink">
        {reference.statuteName} {reference.articleNumber}
      </p>
      <p className="mt-1.5 text-sm leading-6 text-ink-soft">{reference.plainSummaryKo}</p>
      <a
        href={reference.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-gold hover:underline"
      >
        출처 보기
        <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
      </a>
    </div>
  );
}
