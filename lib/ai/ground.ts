import { getAnthropicClient, GROUND_MODEL } from "./client";
import { GroundedAnswerSchema, type GroundedAnswer } from "./types";
import { zodToToolInputSchema } from "./zodTool";
import type { LawReferenceView } from "@/lib/db/queries";
import type { ChatHistoryItem } from "@/lib/types/chat";

const TOOL_NAME = "generate_grounded_reply";

export async function groundAndGenerate(
  messages: ChatHistoryItem[],
  references: LawReferenceView[],
): Promise<GroundedAnswer> {
  const client = getAnthropicClient();

  const referenceListText = references
    .map((r) => `- id: ${r.id}\n  ${r.statuteName} ${r.articleNumber}: ${r.plainSummaryKo}`)
    .join("\n");

  const response = await client.messages.create({
    model: GROUND_MODEL,
    max_tokens: 1500,
    system: `너는 청소년과 대화하면서 법률 상황을 쉬운 말로 설명해주는 AI 법률 친구야. 지금까지의 대화 흐름을 이어받아서, 마지막 사용자 메시지에 자연스럽게 대화체로 답해.

아래는 이 상황과 관련해서 미리 검증된 법률 조항 목록이야. 조항을 인용할 때는 반드시 이 목록의 id만 citedReferenceIds에 넣어야 해. 목록에 없는 조항을 새로 지어내거나 추측해서 언급하면 안 돼.

법률 조항 목록:
${referenceListText || "(목록 없음)"}

규칙:
- 목록이 비어있거나 상황과 실제로 관련된 조항이 없다고 판단되면 hasRelevantReference를 false로 하고 citedReferenceIds는 빈 배열로 응답해.
- reply는 대화의 한 턴으로서 자연스럽게 이어지는 답변이어야 해. 이미 이전 턴에서 설명한 내용을 굳이 반복하지 말고, 마지막 메시지가 묻거나 말한 것에 집중해서 답해.
- reply는 대화 내용(누가 무엇을 했는지)을 기준으로 써야 해. 법률 조항 설명에 예시로 나온 상황(예: 채팅방 괴롭힘)은 참고용일 뿐이니, 대화에 없는 예시를 사용자가 겪은 일처럼 단정해서 쓰면 안 돼.
- reply는 어렵지 않은 말로, 공감하는 어조로 2~4문장 정도로 써.
- 이번 턴에서 새롭게 안내할 구체적인 행동 단계가 있으면 copingSteps에 순서대로 적어(최대 8개). 이미 앞서 안내한 단계를 반복하거나, 이번 턴에 새로 안내할 행동이 없으면 copingSteps는 빈 배열로 둬.
- citedReferenceIds에는 이번 reply에서 실제로 활용한 조항의 id만 넣어. 이미 이전 턴에서 언급했더라도 이번 답변과 관련 없으면 넣지 마. 목록에 없는 id를 만들어내지 마.
- 이모지는 쓰지 마.`,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
    tools: [
      {
        name: TOOL_NAME,
        description: "대화의 다음 턴으로 이어지는 답변과 인용한 법률 조항 id를 반환한다.",
        input_schema: zodToToolInputSchema(GroundedAnswerSchema),
      },
    ],
    tool_choice: { type: "tool", name: TOOL_NAME },
  });

  const toolUse = response.content.find((block) => block.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("근거 생성 모델이 구조화된 응답을 반환하지 않았습니다.");
  }

  const parsed = GroundedAnswerSchema.parse(toolUse.input);

  // 신뢰 경계: 모델이 실제로 주입된 id만 인용했는지 서버가 다시 검증한다.
  const allowedIds = new Set(references.map((r) => r.id));
  const safeCitedIds = parsed.citedReferenceIds.filter((id) => allowedIds.has(id));
  if (safeCitedIds.length !== parsed.citedReferenceIds.length) {
    console.warn("[ai/ground] 모델이 주입되지 않은 law_reference id를 인용함", {
      allowed: [...allowedIds],
      returned: parsed.citedReferenceIds,
    });
  }

  return { ...parsed, citedReferenceIds: safeCitedIds };
}
