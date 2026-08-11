import { getAnthropicClient, CLASSIFY_MODEL } from "./client";
import { buildClassificationSchema, type Classification } from "./types";
import { zodToToolInputSchema } from "./zodTool";
import type { ChatHistoryItem } from "@/lib/types/chat";

type CategoryOption = { slug: string; nameKo: string };

const TOOL_NAME = "classify_situation";

export async function classifySituation(
  messages: ChatHistoryItem[],
  categoryOptions: CategoryOption[],
): Promise<Classification> {
  const client = getAnthropicClient();
  const schema = buildClassificationSchema(categoryOptions.map((c) => c.slug));

  const categoryListText = categoryOptions
    .map((c) => `- ${c.slug}: ${c.nameKo}`)
    .join("\n");

  const response = await client.messages.create({
    model: CLASSIFY_MODEL,
    max_tokens: 512,
    system: `너는 청소년이 AI 법률 친구와 나누는 대화를 읽고, 지금 대화가 어떤 종류인지 분류하는 분류기야. 대화 전체(이전 메시지 포함)를 참고해서 마지막 사용자 메시지가 어떤 맥락인지 판단해.

이 서비스는 두 가지를 도와줄 수 있어:
1) 사용자가 실제로 겪은 억울한 상황 → 아래 카테고리 목록 중 하나로 분류하고 그 상황에 맞는 대처법을 안내
2) 자신이 겪은 일이 아니라 법 자체에 대한 일반적인 궁금증(예: "미성년자도 계약할 수 있어요?", "저작권이 뭐예요?", "고소랑 신고는 뭐가 달라요?") → 일반 법률 질문으로 답변

카테고리 목록(이 목록에 있는 slug만 categorySlug로 사용할 것):
${categoryListText}

규칙:
- 사용자가 자신이 실제로 겪은 상황을 이야기하고 있고, 대화 전체를 보고 무슨 일이 있었는지 대략적으로라도 파악되면 위 카테고리 중 가장 가까운 것으로 outcome을 "situation"으로, categorySlug를 지정해. 정확한 날짜·장소 같은 세부 정보가 없어도 카테고리를 판단할 수 있으면 그걸로 충분해.
- 이전 메시지에서 이미 특정 카테고리로 이야기하고 있었다면, 마지막 메시지가 짧은 되물음이나 맞장구여도 같은 카테고리로 이어서 "situation"으로 분류해.
- 사용자가 자신의 상황이 아니라 법률 개념·제도 자체에 대해 묻고 있으면(위 카테고리에 딱 맞지 않아도 괜찮음) outcome을 "general_question"으로, categorySlug는 null로 응답해.
- 대화 전체를 봐도 한두 단어뿐이거나 상황인지 궁금증인지조차 전혀 알 수 없을 때만 outcome을 "needs_more_detail"로, categorySlug는 null로 응답해.
- 법률과 전혀 무관한 내용(일상 대화, 잡담 등)이면 outcome을 "off_topic"으로, categorySlug는 null로 응답해.
- categorySlug는 outcome이 "situation"일 때만 목록에 있는 slug 중 하나로 채우고, 목록에 없는 값을 만들어내지 마.
- 여러 카테고리에 걸쳐 있어도 지금 대화의 핵심이 되는 것 하나만 골라.`,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
    tools: [
      {
        name: TOOL_NAME,
        description: "지금까지의 대화가 상황/일반 질문/정보부족/무관 중 무엇인지 분류한 결과를 반환한다.",
        input_schema: zodToToolInputSchema(schema),
      },
    ],
    tool_choice: { type: "tool", name: TOOL_NAME },
  });

  const toolUse = response.content.find((block) => block.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("분류 모델이 구조화된 응답을 반환하지 않았습니다.");
  }

  return schema.parse(toolUse.input);
}
