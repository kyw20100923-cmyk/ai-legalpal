import { CategoryCard } from "@/components/CategoryCard";
import type { categories } from "@/lib/db/schema";

export function CategoryGrid({
  categories: items,
}: {
  categories: (typeof categories.$inferSelect)[];
}) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-1">
      {items.map((c) => (
        <CategoryCard
          key={c.id}
          slug={c.slug}
          nameKo={c.nameKo}
          descriptionKo={c.descriptionKo}
          iconName={c.iconName}
        />
      ))}
    </div>
  );
}
