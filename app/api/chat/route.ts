import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { getDb } from "@/lib/db/client";
import { consultations } from "@/lib/db/schema";
import { getCategories, getCategoryDetail } from "@/lib/db/queries";
import { classifySituation } from "@/lib/ai/classify";
import { groundAndGenerate } from "@/lib/ai/ground";
import { answerGeneralQuestion } from "@/lib/ai/general";
import type { AssistantTurn } from "@/lib/types/chat";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      }),
    )
    .min(1),
});

const NEEDS_MORE_DETAIL_MESSAGE =
  "상황을 조금 더 자세히 이야기해줄 수 있을까요? 예: 언제, 어디서, 어떤 일이 있었는지 알려주세요.";
const NO_REFERENCE_MESSAGE =
  "관련 법률 정보를 아직 준비 중이에요. 대신 아래 상담 기관에 문의해보세요.";
const OFF_TOPIC_MESSAGE =
  "저는 법률과 관련된 상황이나 궁금한 점에 대해서만 도와줄 수 있어요. 법과 관련된 이야기를 편하게 물어봐줘.";
const GENERIC_ERROR_MESSAGE = "잠시 후 다시 시도해주세요.";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ status: "error", reply: "잘못된 요청입니다." }, { status: 400 });
  }

  const parsedBody = RequestSchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json({ status: "error", reply: "잘못된 요청입니다." }, { status: 400 });
  }

  const { messages } = parsedBody.data;
  const lastMessage = messages[messages.length - 1];
  if (lastMessage.role !== "user") {
    return NextResponse.json({ status: "error", reply: "잘못된 요청입니다." }, { status: 400 });
  }

  const session = await auth();

  // 로그인한 회원만 대화 내용을 저장해서 다음에 이어서 이야기할 수 있게 한다. 비회원은 저장하지 않는다.
  async function respond(turn: AssistantTurn, status = 200) {
    if (session?.user) {
      try {
        await getDb().insert(consultations).values({
          userId: session.user.id,
          inputText: lastMessage.content,
          detectedCategoryId: turn.category?.id ?? null,
          aiResponseJson: turn,
        });
      } catch (err) {
        console.error("[api/chat] 상담 기록 저장 실패", err);
      }
    }
    return NextResponse.json(turn, { status });
  }

  // 대화 첫 메시지가 너무 짧으면 AI 호출 없이 바로 안내 — 후속 메시지는 맥락이 있으므로 짧아도 분류기로 넘긴다.
  if (messages.length === 1 && lastMessage.content.trim().length < 10) {
    return respond({ status: "needs_more_detail", reply: NEEDS_MORE_DETAIL_MESSAGE });
  }

  try {
    const categories = await getCategories();
    const classification = await classifySituation(
      messages,
      categories.map((c) => ({ slug: c.slug, nameKo: c.nameKo })),
    );

    if (classification.outcome === "needs_more_detail") {
      console.log("[api/chat] needs_more_detail:", classification.reason);
      return respond({ status: "needs_more_detail", reply: NEEDS_MORE_DETAIL_MESSAGE });
    }

    if (classification.outcome === "off_topic") {
      console.log("[api/chat] off_topic:", classification.reason);
      return respond({ status: "off_topic", reply: OFF_TOPIC_MESSAGE });
    }

    if (classification.outcome === "general_question") {
      const { reply } = await answerGeneralQuestion(messages);
      return respond({ status: "general_question", reply });
    }

    // outcome === "situation"
    if (!classification.categorySlug) {
      console.error("[api/chat] situation인데 categorySlug가 없음", classification);
      return NextResponse.json({ status: "error", reply: GENERIC_ERROR_MESSAGE }, { status: 500 });
    }

    const detail = await getCategoryDetail(classification.categorySlug);
    if (!detail) {
      console.error("[api/chat] 분류기가 존재하지 않는 categorySlug를 반환함", classification);
      return NextResponse.json({ status: "error", reply: GENERIC_ERROR_MESSAGE }, { status: 500 });
    }

    const categorySummary = {
      id: detail.category.id,
      slug: detail.category.slug,
      nameKo: detail.category.nameKo,
    };

    if (detail.lawReferences.length === 0) {
      return respond({
        status: "no_reference_found",
        category: categorySummary,
        reply: NO_REFERENCE_MESSAGE,
        counselingOrgs: detail.counselingOrgs,
      });
    }

    const grounded = await groundAndGenerate(messages, detail.lawReferences);

    if (!grounded.hasRelevantReference) {
      return respond({
        status: "no_reference_found",
        category: categorySummary,
        reply: NO_REFERENCE_MESSAGE,
        counselingOrgs: detail.counselingOrgs,
      });
    }

    const citedLawReferences = detail.lawReferences.filter((ref) =>
      grounded.citedReferenceIds.includes(ref.id),
    );

    return respond({
      status: "ok",
      category: categorySummary,
      reply: grounded.reply,
      copingSteps: grounded.copingSteps,
      lawReferences: citedLawReferences,
      counselingOrgs: detail.counselingOrgs,
    });
  } catch (err) {
    console.error("[api/chat]", err);
    return NextResponse.json({ status: "error", reply: GENERIC_ERROR_MESSAGE }, { status: 502 });
  }
}
