import { z } from "zod";

/** zod 스키마를 Anthropic tool의 input_schema로 바꾼다 ($schema 키는 제거). */
export function zodToToolInputSchema(schema: z.ZodType) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- 구조분해로 $schema 키만 제거하는 용도
  const { $schema, ...jsonSchema } = z.toJSONSchema(schema) as Record<string, unknown>;
  return jsonSchema as { type: "object"; [key: string]: unknown };
}
