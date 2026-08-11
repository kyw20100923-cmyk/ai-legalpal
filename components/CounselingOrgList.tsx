import { Phone, Globe } from "lucide-react";
import type { CounselingOrgView } from "@/lib/db/queries";

export function CounselingOrgList({ orgs }: { orgs: CounselingOrgView[] }) {
  if (orgs.length === 0) return null;

  return (
    <div className="space-y-3">
      {orgs.map((org) => (
        <div
          key={org.id}
          className="flex items-center justify-between gap-3 rounded-lg border border-hairline bg-surface p-4 shadow-sm"
        >
          <div>
            <p className="font-display text-sm text-ink">{org.nameKo}</p>
            {org.descriptionKo && (
              <p className="mt-1 text-xs leading-5 text-ink-soft">{org.descriptionKo}</p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {org.phone && (
              <a
                href={`tel:${org.phone}`}
                className="flex items-center gap-1.5 rounded-full bg-navy px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-soft"
              >
                <Phone className="h-3.5 w-3.5" strokeWidth={1.75} />
                {org.phone}
              </a>
            )}
            {org.websiteUrl && (
              <a
                href={org.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center rounded-full border border-hairline p-2 text-ink-soft"
                aria-label={`${org.nameKo} 웹사이트`}
              >
                <Globe className="h-4 w-4" strokeWidth={1.75} />
              </a>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
