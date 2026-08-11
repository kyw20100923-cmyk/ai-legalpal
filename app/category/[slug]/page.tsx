import Link from "next/link";
import { ArrowLeft, ListChecks, ScrollText, HeartHandshake } from "lucide-react";
import { getCategoryDetail } from "@/lib/db/queries";
import { resolveCategoryIcon } from "@/lib/icons";
import { LawCitationCard } from "@/components/LawCitationCard";
import { CounselingOrgList } from "@/components/CounselingOrgList";
import { ErrorState } from "@/components/ErrorState";

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = await getCategoryDetail(slug);

  if (!detail) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-10 sm:px-8">
        <ErrorState message="정보를 가져오지 못했어요. 잠시 후 다시 시도해주세요." />
      </div>
    );
  }

  const { category, lawReferences, counselingOrgs, copingSteps } = detail;
  const hasContent = lawReferences.length > 0 || copingSteps.length > 0;
  const Icon = resolveCategoryIcon(category.iconName);

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
      <Link href="/" className="flex items-center gap-1.5 text-sm text-ink-soft hover:text-gold">
        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
        전체 카테고리
      </Link>

      <div className="mt-5 flex items-center gap-4 rounded-lg border border-hairline bg-gold-soft/30 p-5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface text-gold shadow-sm">
          {/* eslint-disable-next-line react-hooks/static-components -- resolveCategoryIcon returns a stable reference from a fixed lookup table, never a freshly created component */}
          <Icon className="h-6 w-6" strokeWidth={1.75} />
        </span>
        <div>
          <h1 className="font-display text-xl text-ink">{category.nameKo}</h1>
          {category.descriptionKo && (
            <p className="mt-0.5 text-sm text-ink-soft">{category.descriptionKo}</p>
          )}
        </div>
      </div>

      {!hasContent ? (
        <div className="mt-8">
          <ErrorState message="정보를 가져오지 못했어요. 잠시 후 다시 시도해주세요." />
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-start">
          <div className="md:w-3/5">
            {copingSteps.length > 0 && (
              <section>
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold">
                  <ListChecks className="h-3.5 w-3.5" strokeWidth={1.75} />
                  이렇게 대처해보세요
                </h2>
                <ol className="mt-3 space-y-3">
                  {copingSteps.map((step) => (
                    <li
                      key={step.id}
                      className="flex gap-3 rounded-lg border border-hairline bg-surface p-4 shadow-sm"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">
                        {step.stepOrder}
                      </span>
                      <p className="text-sm leading-6 text-ink">{step.stepTextKo}</p>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>

          <div className="space-y-8 md:w-2/5">
            {lawReferences.length > 0 && (
              <section>
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold">
                  <ScrollText className="h-3.5 w-3.5" strokeWidth={1.75} />
                  관련 법률 조항
                </h2>
                <div className="mt-3 space-y-3">
                  {lawReferences.map((ref) => (
                    <LawCitationCard key={ref.id} reference={ref} />
                  ))}
                </div>
              </section>
            )}

            {counselingOrgs.length > 0 && (
              <section>
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold">
                  <HeartHandshake className="h-3.5 w-3.5" strokeWidth={1.75} />
                  무료 상담 기관
                </h2>
                <div className="mt-3">
                  <CounselingOrgList orgs={counselingOrgs} />
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
