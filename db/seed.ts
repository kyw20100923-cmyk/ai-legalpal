import { config } from "dotenv";

config({ path: ".env.local" });

import { getDb } from "../lib/db/client";
import {
  categories,
  lawReferences,
  lawReferenceCategories,
  counselingOrganizations,
  counselingOrgCategories,
  categoryCopingSteps,
} from "../lib/db/schema";
import { eq } from "drizzle-orm";

import categoriesData from "./seed-data/categories.json";
import lawReferencesData from "./seed-data/law-references.json";
import counselingOrgsData from "./seed-data/counseling-orgs.json";
import copingStepsData from "./seed-data/category-coping-steps.json";

async function main() {
  const db = getDb();

  console.log("카테고리 시드 중...");
  const categoryIdBySlug = new Map<string, string>();
  for (const c of categoriesData) {
    const [row] = await db
      .insert(categories)
      .values({
        slug: c.slug,
        nameKo: c.nameKo,
        descriptionKo: c.descriptionKo,
        iconName: c.iconName,
        sortOrder: c.sortOrder,
      })
      .onConflictDoUpdate({
        target: categories.slug,
        set: {
          nameKo: c.nameKo,
          descriptionKo: c.descriptionKo,
          iconName: c.iconName,
          sortOrder: c.sortOrder,
        },
      })
      .returning({ id: categories.id, slug: categories.slug });
    categoryIdBySlug.set(row.slug, row.id);
  }

  console.log("법률 조항 시드 중...");
  for (const ref of lawReferencesData) {
    const [row] = await db
      .insert(lawReferences)
      .values({
        statuteName: ref.statuteName,
        articleNumber: ref.articleNumber,
        plainSummaryKo: ref.plainSummaryKo,
        sourceUrl: ref.sourceUrl,
      })
      .onConflictDoUpdate({
        target: [lawReferences.statuteName, lawReferences.articleNumber],
        set: {
          plainSummaryKo: ref.plainSummaryKo,
          sourceUrl: ref.sourceUrl,
          updatedAt: new Date(),
        },
      })
      .returning({ id: lawReferences.id });

    for (const slug of ref.categorySlugs) {
      const categoryId = categoryIdBySlug.get(slug);
      if (!categoryId) {
        console.warn(`알 수 없는 카테고리 slug: ${slug} (${ref.statuteName} ${ref.articleNumber})`);
        continue;
      }
      await db
        .insert(lawReferenceCategories)
        .values({ lawReferenceId: row.id, categoryId })
        .onConflictDoNothing();
    }
  }

  console.log("상담 기관 시드 중...");
  for (const org of counselingOrgsData) {
    const existing = await db.query.counselingOrganizations.findFirst({
      where: (t, { and, eq: eqOp }) =>
        and(eqOp(t.nameKo, org.nameKo), eqOp(t.phone, org.phone ?? "")),
    });

    let orgId: string;
    if (existing) {
      await db
        .update(counselingOrganizations)
        .set({
          websiteUrl: org.websiteUrl,
          descriptionKo: org.descriptionKo,
          isFree: org.isFree,
          sortOrder: org.sortOrder,
        })
        .where(eq(counselingOrganizations.id, existing.id));
      orgId = existing.id;
    } else {
      const [inserted] = await db
        .insert(counselingOrganizations)
        .values({
          nameKo: org.nameKo,
          phone: org.phone,
          websiteUrl: org.websiteUrl,
          descriptionKo: org.descriptionKo,
          isFree: org.isFree,
          sortOrder: org.sortOrder,
        })
        .returning({ id: counselingOrganizations.id });
      orgId = inserted.id;
    }

    for (const slug of org.categorySlugs) {
      const categoryId = categoryIdBySlug.get(slug);
      if (!categoryId) {
        console.warn(`알 수 없는 카테고리 slug: ${slug} (${org.nameKo})`);
        continue;
      }
      await db
        .insert(counselingOrgCategories)
        .values({ counselingOrgId: orgId, categoryId })
        .onConflictDoNothing();
    }
  }

  console.log("카테고리별 대처 단계 시드 중...");
  for (const [slug, steps] of Object.entries(copingStepsData)) {
    const categoryId = categoryIdBySlug.get(slug);
    if (!categoryId) {
      console.warn(`알 수 없는 카테고리 slug: ${slug}`);
      continue;
    }
    // 재실행 시 중복 생성을 막기 위해 해당 카테고리의 기존 단계를 지우고 다시 씀
    await db
      .delete(categoryCopingSteps)
      .where(eq(categoryCopingSteps.categoryId, categoryId));

    for (let i = 0; i < steps.length; i++) {
      await db.insert(categoryCopingSteps).values({
        categoryId,
        stepOrder: i + 1,
        stepTextKo: steps[i],
      });
    }
  }

  console.log("시드 완료.");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
