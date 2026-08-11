import { z } from "zod";

export function buildClassificationSchema(categorySlugs: string[]) {
  const slugEnum =
    categorySlugs.length > 0
      ? z.enum(categorySlugs as [string, ...string[]])
      : z.string();

  return z.object({
    outcome: z.enum(["situation", "general_question", "needs_more_detail", "off_topic"]),
    categorySlug: slugEnum.nullable(),
    reason: z.string(),
  });
}

export type Classification = {
  outcome: "situation" | "general_question" | "needs_more_detail" | "off_topic";
  categorySlug: string | null;
  reason: string;
};

export const GroundedAnswerSchema = z.object({
  hasRelevantReference: z.boolean(),
  reply: z.string(),
  copingSteps: z.array(z.string()).max(8),
  citedReferenceIds: z.array(z.string().uuid()),
});

export type GroundedAnswer = z.infer<typeof GroundedAnswerSchema>;
