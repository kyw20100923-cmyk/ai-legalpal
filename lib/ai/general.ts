import { getAnthropicClient, GROUND_MODEL } from "./client";
import type { ChatHistoryItem } from "@/lib/types/chat";

/**
 * 특정 카테고리에 딱 맞지 않는 일반적인 법률 궁금증에 답한다.
 * 큐레이션된 law_references 목록이 없으므로, 구체적인 조항 번호나 처벌 수위 같은
 * 확정적 법적 사실은 절대 지어내지 말고 상담 기관 확인을 안내하도록 프롬프트로 제약한다
 * (citedReferenceIds 검증 대신, 애초에 구체적 인용을 하지 않게 하는 방식으로 신뢰 경계를 유지).
 */
export async function answerGeneralQuestion(messages: ChatHistoryItem[]): Promise<{ reply: string }> {
  const client = getAnthropicClient();

  const response = await client.messages.create({
    model: GROUND_MODEL,
    max_tokens: 1000,
    system: `너는 청소년에게 법률 지식을 쉬운 말로 설명해주는 AI 법률 친구야. 지금 사용자는 자신이 겪은 특정 사건을 이야기하는 게 아니라, 법에 대한 일반적인 궁금증을 묻고 있어.

규칙:
- 어렵지 않은 말로, 친근하고 대화하듯 답해. 2~5문장 정도가 적당해.
- 개념이나 원칙 수준의 일반적인 설명(예: "미성년자 계약은 부모님 동의가 없으면 취소할 수 있는 경우가 많아")은 자유롭게 해도 괜찮아.
- 정확한 법 이름, 조항 번호, 처벌 형량, 판례처럼 구체적이고 확정적인 법적 사실은 근거 없이 지어내서 말하지 마. 그런 세부사항이 필요한 질문이면 "정확한 건 대한법률구조공단(132) 같은 무료 법률상담 기관에 확인해보는 게 정확해"라고 안내해.
- 대화 맥락이 있으면 이어서 답하고, 이미 답한 내용을 굳이 반복하지 마.
- 이모지는 쓰지 마.`,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
  });

  const textBlock = response.content.find((block) => block.type === "text");
  return {
    reply: textBlock && textBlock.type === "text" ? textBlock.text : "잠시 후 다시 시도해주세요.",
  };
}
