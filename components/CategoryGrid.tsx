import { CategoryCard } from "@/components/CategoryCard";
import type { categories } from "@/lib/db/schema";

export function CategoryGrid({
  categories: items,
}: {
  categories: (typeof categories.$inferSelect)[];
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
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
