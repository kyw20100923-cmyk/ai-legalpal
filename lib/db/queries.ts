import { eq } from "drizzle-orm";
import { getDb } from "./client";
import {
  categories,
  lawReferences,
  lawReferenceCategories,
  counselingOrganizations,
  counselingOrgCategories,
  categoryCopingSteps,
  consultations,
} from "./schema";

export async function getCategories() {
  const db = getDb();
  return db.select().from(categories).orderBy(categories.sortOrder);
}

export async function getRecentConsultations(userId: string) {
  const db = getDb();
  return db
    .select()
    .from(consultations)
    .where(eq(consultations.userId, userId))
    .orderBy(consultations.createdAt);
}

export type LawReferenceView = {
  id: string;
  statuteName: string;
  articleNumber: string;
  plainSummaryKo: string;
  officialTextKo: string | null;
  sourceUrl: string;
};

export type CounselingOrgView = {
  id: string;
  nameKo: string;
  phone: string | null;
  websiteUrl: string | null;
  descriptionKo: string | null;
  isFree: boolean;
  sortOrder: number;
};

export type CategoryDetail = {
  category: typeof categories.$inferSelect;
  lawReferences: LawReferenceView[];
  counselingOrgs: CounselingOrgView[];
  copingSteps: (typeof categoryCopingSteps.$inferSelect)[];
};

export async function getCategoryDetail(slug: string): Promise<CategoryDetail | null> {
  const db = getDb();

  const category = await db.query.categories.findFirst({
    where: eq(categories.slug, slug),
  });
  if (!category) return null;

  const [refs, orgs, steps] = await Promise.all([
    db
      .select({
        id: lawReferences.id,
        statuteName: lawReferences.statuteName,
        articleNumber: lawReferences.articleNumber,
        plainSummaryKo: lawReferences.plainSummaryKo,
        officialTextKo: lawReferences.officialTextKo,
        sourceUrl: lawReferences.sourceUrl,
      })
      .from(lawReferences)
      .innerJoin(
        lawReferenceCategories,
        eq(lawReferenceCategories.lawReferenceId, lawReferences.id),
      )
      .where(eq(lawReferenceCategories.categoryId, category.id)),

    db
      .select({
        id: counselingOrganizations.id,
        nameKo: counselingOrganizations.nameKo,
        phone: counselingOrganizations.phone,
        websiteUrl: counselingOrganizations.websiteUrl,
        descriptionKo: counselingOrganizations.descriptionKo,
        isFree: counselingOrganizations.isFree,
        sortOrder: counselingOrganizations.sortOrder,
      })
      .from(counselingOrganizations)
      .innerJoin(
        counselingOrgCategories,
        eq(counselingOrgCategories.counselingOrgId, counselingOrganizations.id),
      )
      .where(eq(counselingOrgCategories.categoryId, category.id))
      .orderBy(counselingOrganizations.sortOrder),

    db
      .select()
      .from(categoryCopingSteps)
      .where(eq(categoryCopingSteps.categoryId, category.id))
      .orderBy(categoryCopingSteps.stepOrder),
  ]);

  return { category, lawReferences: refs, counselingOrgs: orgs, copingSteps: steps };
}
