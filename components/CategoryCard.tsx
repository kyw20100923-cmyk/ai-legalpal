import Link from "next/link";
import { resolveCategoryIcon } from "@/lib/icons";

export function CategoryCard({
  slug,
  nameKo,
  descriptionKo,
  iconName,
}: {
  slug: string;
  nameKo: string;
  descriptionKo: string | null;
  iconName: string;
}) {
  const Icon = resolveCategoryIcon(iconName);

  return (
    <Link
      href={`/category/${slug}`}
      className="flex w-44 shrink-0 flex-col gap-2.5 rounded-lg border border-hairline bg-surface p-4 shadow-sm transition-colors hover:border-gold/40"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-soft text-gold">
        {/* eslint-disable-next-line react-hooks/static-components -- resolveCategoryIcon returns a stable reference from a fixed lookup table, never a freshly created component */}
        <Icon className="h-5 w-5" strokeWidth={1.75} />
      </span>
      <span className="font-display text-sm text-ink">{nameKo}</span>
      {descriptionKo && (
        <span className="line-clamp-2 text-xs leading-5 text-ink-soft">{descriptionKo}</span>
      )}
    </Link>
  );
}
