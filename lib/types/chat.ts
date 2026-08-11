import type { LawReferenceView, CounselingOrgView } from "@/lib/db/queries";

export type ChatCategorySummary = { id: string; slug: string; nameKo: string };

export type ChatTurnStatus =
  | "ok"
  | "general_question"
  | "needs_more_detail"
  | "off_topic"
  | "no_reference_found"
  | "error";

/** 서버가 한 턴의 응답으로 돌려주는 값. reply는 모든 상태에서 대화체로 보여줄 문장. */
export type AssistantTurn = {
  status: ChatTurnStatus;
  reply: string;
  category?: ChatCategorySummary;
  copingSteps?: string[];
  lawReferences?: LawReferenceView[];
  counselingOrgs?: CounselingOrgView[];
};

export type ChatMessage =
  | { id: string; role: "user"; content: string }
  | ({ id: string; role: "assistant" } & AssistantTurn);

/** 서버로 보내는 대화 기록 — 화면에만 있는 부가 정보(status, 인용 등)는 제외한 순수 role/content */
export type ChatHistoryItem = { role: "user" | "assistant"; content: string };
