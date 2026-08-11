# AI 법률 친구 — 구현 설계서 (implementation.md)

> 이 문서는 `ai 법률친구 기획서.txt`의 기획 내용을 실제로 개발하기 위한 기술 구현 설계서입니다.
> 대상 스택: **Node.js, TypeScript, Next.js(Vercel 배포), Neon(Postgres), Tailwind CSS, lucide-react**
> AI: **Anthropic Claude API** / 인증: **Auth.js(NextAuth v5)** 기반 회원가입·로그인

---

## 목차

1. [전체 아키텍처](#1-전체-아키텍처)
2. [신뢰성 설계 — 법률 정보 할루시네이션 방지](#2-신뢰성-설계--법률-정보-할루시네이션-방지)
3. [데이터베이스 스키마 (Neon Postgres)](#3-데이터베이스-스키마-neon-postgres)
4. [인증 설계 (Auth.js)](#4-인증-설계-authjs)
5. [API 설계](#5-api-설계)
6. [AI 연동 설계 (Anthropic Claude)](#6-ai-연동-설계-anthropic-claude)
7. [프론트엔드 구조 (반응형 · 모바일 대응)](#7-프론트엔드-구조-반응형--모바일-대응)
8. [시드 데이터 계획](#8-시드-데이터-계획)
9. [구현 단계 (Phase 1~4)](#9-구현-단계-phase-14)
10. [프로젝트 폴더 구조 요약](#10-프로젝트-폴더-구조-요약)

---

## 1. 전체 아키텍처

### 1.1 스택 요약 및 선택 이유

| 영역 | 선택 | 이유 |
|---|---|---|
| 프레임워크 | Next.js 14+ (App Router) + TypeScript | 하나의 코드베이스로 웹/모바일 웹 대응, Vercel 배포에 최적화 |
| DB 접근 | Drizzle ORM + `@neondatabase/serverless` (HTTP 드라이버) | Vercel 서버리스 함수는 생명주기가 짧아 일반 TCP 커넥션 풀이 잘 맞지 않음. Neon serverless driver는 HTTP/WebSocket 기반이라 커넥션 풀 고갈 문제가 없고 Edge/Node 런타임 모두 지원. Prisma보다 바이너리 엔진이 없어 콜드스타트가 가벼움 |
| 스타일 | Tailwind CSS | 반응형 브레이크포인트로 모바일/데스크톱 UI 분기 처리에 적합 |
| 아이콘 | lucide-react | 이모지 전면 배제, 카테고리/상태 아이콘 전부 컴포넌트로 통일 |
| AI | Anthropic Claude API (`@anthropic-ai/sdk`) | 구조화된 출력(tool use) 지원, 한국어 설명 품질 |
| 인증 | Auth.js (NextAuth v5) + Drizzle Adapter | Next.js/Drizzle/Neon 조합에서 표준적으로 쓰이는 인증 라이브러리 |
| 배포 | Vercel | Next.js와 1:1 대응, Neon과의 통합 용이 |

### 1.2 요청 흐름

```
[Browser]
  ├─ 카테고리 탐색 → Server Component가 Drizzle로 Neon 직접 조회 (AI 호출 없음, 즉시 응답)
  └─ 자유 텍스트 입력 → POST /api/analyze
                          │
                          ▼
                 lib/ai/classify.ts   — 1단계: 카테고리 분류 (Claude, 구조화된 출력)
                          │
                          ▼
              (분류된 category로 Neon에서 law_references,
               counseling_organizations 조회 — 순수 서버 코드)
                          │
                          ▼
                 lib/ai/ground.ts     — 2단계: 조회된 목록만 인용하도록 제한한
                                        프롬프트로 Claude 재호출 → 설명 + 대처단계 생성
                          │
                          ▼
              서버가 citedReferenceIds ⊆ 주입된 ID 집합인지 검증
                          │
                          ▼
              로그인 상태면 consultations 테이블에 저장
                          │
                          ▼
                     [Browser] 결과 렌더링
```

### 1.3 환경 변수 (Vercel Project Environment Variables)

```
DATABASE_URL=            # Neon pooled connection string
ANTHROPIC_API_KEY=       # Claude API 키 (서버 전용, NEXT_PUBLIC_ 접두사 절대 금지)
AUTH_SECRET=             # Auth.js 세션 암호화 키
AUTH_GOOGLE_ID=          # (선택) Google OAuth
AUTH_GOOGLE_SECRET=
```

`.env.example`을 커밋해 두고 실제 값은 Vercel 대시보드(Production/Preview/Development)와 로컬 `.env.local`에만 둔다.

---

## 2. 신뢰성 설계 — 법률 정보 할루시네이션 방지

기획서의 이해관계자 분석에서 **법률 전문가**가 가장 우려하는 지점은 "AI가 부정확한 법률 정보를 줄 수 있다"는 것입니다. 청소년 사용자는 이를 스스로 검증하기 어렵기 때문에, 이 문제는 프롬프트로 "잘 부탁"하는 방식이 아니라 **구조적으로 차단**해야 합니다.

### 2.1 원칙: LLM은 절대 조항 번호를 스스로 생성하지 않는다

LLM의 역할을 다음 두 가지로만 제한합니다.

1. **분류(classify)**: 사용자의 자유 텍스트를 사전에 정의되고 DB에 저장된 카테고리 중 하나로 분류 (혹은 "정보부족"/"무관"으로 분류)
2. **설명 생성(ground & generate)**: 분류된 카테고리에 대해 **서버 코드가 DB에서 미리 큐레이션한 법률 조항·상담기관 목록**을 조회한 뒤, 그 목록만 인용하도록 프롬프트로 제한한 상태에서 쉬운 말 설명과 단계별 대처법을 생성

즉 "이 상황에 어떤 법 조항이 적용되는가"는 **사람이 미리 만든 DB(법률 전문가 검수 가능)**가 결정하고, AI는 "이미 정해진 근거를 바탕으로 어떻게 쉽게 설명할까"만 담당합니다.

### 2.2 2단계 파이프라인

```
1단계 — 분류 (모델: Claude Haiku급, 빠르고 저렴)
  입력: 사용자 자유 텍스트 + (매 요청마다 DB에서 동적으로 구성한) 카테고리 slug enum
  출력(구조화): {
    outcome: "classified" | "needs_more_detail" | "off_topic",
    categorySlug: string | null,
    reason: string   // 내부 로그용
  }

2단계 — 근거 기반 생성 (모델: Claude Sonnet급, 품질 우선)
  서버: category로 law_references + counseling_organizations 조회
  입력: 사용자 원문 + 조회된 [{id, statute_name, article_number, plain_summary_ko, source_url}, ...]
        + "아래 목록에 있는 조항만 인용하라. 목록에 없는 조항을 만들어내지 마라"는
          시스템 프롬프트 제약
  출력(구조화): {
    hasRelevantReference: boolean,
    explanation: string,          // 쉬운 말 설명
    copingSteps: string[],        // 단계별 대처 방법
    citedReferenceIds: string[]   // 반드시 DB id만 참조
  }
```

### 2.3 서버 검증 (진짜 신뢰 경계)

프롬프트 제약은 힌트일 뿐이며, 실제 신뢰 경계는 **서버 코드의 검증**입니다.

```ts
// lib/ai/ground.ts (개념 코드)
const allowedIds = new Set(fedInReferences.map(r => r.id));
const safeCitedIds = result.citedReferenceIds.filter(id => allowedIds.has(id));

if (safeCitedIds.length !== result.citedReferenceIds.length) {
  // 모델이 주입되지 않은 ID를 인용함 — 반드시 로그로 남기고 해당 인용은 버림
  logAiCitationMismatch({ safeCitedIds, raw: result.citedReferenceIds });
}
```

- UI에 렌더링되는 `LawCitationCard`는 모델이 쓴 텍스트가 아니라 **DB row를 id로 다시 조회한 값**을 그린다 (모델이 "제750조"라고 잘못 타이핑해도 화면에는 DB의 정확한 값이 나가도록).
- `citedReferenceIds`가 비어있고 `hasRelevantReference=false`면 → "관련 조항을 찾지 못했다"는 정상 흐름(2.4)으로 처리.

### 2.4 "조항을 찾지 못한 경우"는 예외가 아니라 정상 상태

기획서 스펙에 이미 이 오류 흐름이 명시되어 있습니다. 이를 다음처럼 설계에 반영합니다.

- 분류는 성공했지만 해당 카테고리에 매칭되는 `law_references`가 DB에 0건 → `no_reference_found` 상태로 응답, 그래도 상담 기관 안내는 있으면 계속 보여줌 (전부-아니면-전무 방식 금지)
- 이 상태가 로그에 쌓이는 것 자체가 "이 카테고리에 콘텐츠 보강이 필요하다"는 운영 신호가 됨 → 8장 시드 데이터 성장 프로세스와 연결

---

## 3. 데이터베이스 스키마 (Neon Postgres)

파일: `lib/db/schema.ts` (Drizzle)

```ts
import { pgTable, text, uuid, integer, boolean, timestamp, jsonb, primaryKey } from "drizzle-orm/pg-core";

export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),           // 'school-violence', 'jeonse-fraud'
  nameKo: text("name_ko").notNull(),                 // '학교폭력'
  descriptionKo: text("description_ko"),
  iconName: text("icon_name").notNull(),             // lucide 컴포넌트 이름, 예: 'ShieldAlert'
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const lawReferences = pgTable("law_references", {
  id: uuid("id").primaryKey().defaultRandom(),
  statuteName: text("statute_name").notNull(),       // '민법'
  articleNumber: text("article_number").notNull(),   // '제750조'
  plainSummaryKo: text("plain_summary_ko").notNull(),
  officialTextKo: text("official_text_ko"),
  sourceUrl: text("source_url").notNull(),            // law.go.kr 등
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}); // UNIQUE(statute_name, article_number)

export const lawReferenceCategories = pgTable("law_reference_categories", {
  lawReferenceId: uuid("law_reference_id").notNull().references(() => lawReferences.id, { onDelete: "cascade" }),
  categoryId: uuid("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
}, (t) => ({ pk: primaryKey({ columns: [t.lawReferenceId, t.categoryId] }) }));

export const counselingOrganizations = pgTable("counseling_organizations", {
  id: uuid("id").primaryKey().defaultRandom(),
  nameKo: text("name_ko").notNull(),                  // '대한법률구조공단'
  phone: text("phone"),                                // '132'
  websiteUrl: text("website_url"),
  descriptionKo: text("description_ko"),
  isFree: boolean("is_free").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const counselingOrgCategories = pgTable("counseling_org_categories", {
  counselingOrgId: uuid("counseling_org_id").notNull().references(() => counselingOrganizations.id, { onDelete: "cascade" }),
  categoryId: uuid("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
}, (t) => ({ pk: primaryKey({ columns: [t.counselingOrgId, t.categoryId] }) }));

export const categoryCopingSteps = pgTable("category_coping_steps", {
  id: uuid("id").primaryKey().defaultRandom(),
  categoryId: uuid("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
  stepOrder: integer("step_order").notNull(),
  stepTextKo: text("step_text_ko").notNull(),
});

// ── 인증 (Auth.js Drizzle Adapter 표준 스키마) ──────────────────────
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: timestamp("email_verified"),
  passwordHash: text("password_hash"),  // Credentials 로그인용, OAuth만 쓰는 유저는 null
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const accounts = pgTable("accounts", { /* Auth.js 표준: provider, providerAccountId, userId, tokens... */ });
export const sessions = pgTable("sessions", { /* Auth.js 표준: sessionToken, userId, expires */ });
export const verificationTokens = pgTable("verification_tokens", { /* Auth.js 표준 */ });

// ── 상담 기록 (로그인 사용자만 저장) ─────────────────────────────────
export const consultations = pgTable("consultations", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  inputText: text("input_text").notNull(),
  detectedCategoryId: uuid("detected_category_id").references(() => categories.id),
  aiResponseJson: jsonb("ai_response_json").notNull(),  // 검증된 구조화 응답 전체 (감사용)
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
```

**설계 노트**
- `law_references`는 `(statute_name, article_number)` 유니크 제약으로 시드 재실행 시 upsert 기준이 된다.
- `law_reference_categories` / `counseling_org_categories`는 N:M — 하나의 조항이 여러 상황(예: 개인정보보호법이 '개인정보침해'와 '사이버괴롭힘' 모두에 걸릴 수 있음)에 걸릴 수 있기 때문.
- `consultations`는 **로그인 사용자만** 생성된다 (4장 참고). 비로그인 사용자의 분석 결과는 DB에 남지 않는다.
- 청소년의 민감한 개인 상황이 포함되므로, 마이페이지에서 개별 기록을 **삭제**할 수 있는 기능은 필수로 포함한다.

---

## 4. 인증 설계 (Auth.js)

### 4.1 라이브러리 선택

**Auth.js (NextAuth v5) + `@auth/drizzle-adapter`** — Next.js/Drizzle/Neon 조합에서 가장 표준적으로 쓰이는 조합이며, 세션/계정/토큰 테이블 스키마가 문서화되어 있어 3장의 스키마와 바로 맞물린다.

### 4.2 Provider 구성

- **Credentials (이메일 + 비밀번호)**: 회원가입 시 `bcrypt`로 해시하여 `users.password_hash`에 저장. 만 13~19세 사용자가 가장 간단하게 접근할 수 있는 방식.
- **Google OAuth (선택)**: 학교에서 구글 계정을 쓰는 학생이 많은 점을 고려해 2차 옵션으로 추가. Phase 2에서는 Credentials만으로 시작하고, 필요 시 추가.

### 4.3 접근성 vs 저장 정책 — 로그인은 "필수 관문"이 아니라 "저장 옵션"

이 설계에서 가장 중요한 정책 결정입니다.

- **카테고리 탐색과 AI 분석 자체는 로그인 없이 즉시 사용 가능**해야 합니다. 억울한 일을 당해 급하게 도움이 필요한 청소년에게 회원가입 장벽을 만드는 것은 기획서의 핵심 목적("비용 부담 없이 편리하고 자유롭게")과 충돌합니다.
- 다만 사용자가 **회원가입/로그인** 상태일 때만 `POST /api/analyze` 결과가 `consultations` 테이블에 자동 저장되고, 이후 `/my/history`에서 다시 볼 수 있습니다.
- 비로그인 상태로 분석을 실행하면, 결과는 화면에 표시되지만 저장되지 않으며 결과 하단에 "로그인하면 이 상담 기록을 저장하고 나중에 다시 볼 수 있어요" 안내와 로그인/회원가입 버튼을 노출합니다.

### 4.4 민감 데이터 취급 원칙

- `/api/history`는 세션의 `userId`와 `consultations.userId`가 일치하는 행만 반환 (다른 사용자 기록 접근 불가 — 서버에서 항상 소유권 검증).
- 마이페이지에 개별 기록 **삭제** 버튼 제공 (`DELETE /api/history/[id]`).
- 관리자/운영자용 대시보드를 만들더라도 개별 학생의 `input_text` 원문을 노출하지 않고, `no_reference_found` 발생 빈도 등 **집계 통계**만 보도록 설계 (8.4 참고).

---

## 5. API 설계

### 5.1 `POST /api/analyze/route.ts`

요청:
```ts
{ situationText: string }
```

성공 응답 (`200`):
```ts
{
  status: "ok",
  category: { id: string; slug: string; nameKo: string },
  explanation: string,
  copingSteps: string[],
  lawReferences: Array<{ id: string; statuteName: string; articleNumber: string; plainSummaryKo: string; sourceUrl: string }>,
  counselingOrgs: Array<{ id: string; nameKo: string; phone: string | null; websiteUrl: string | null }>,
  saved: boolean,   // 로그인 상태였고 저장에 성공했는지
}
```

정상 흐름으로 취급하는 상태들 (여전히 HTTP `200`, `status` 필드로 구분 — 4xx/5xx는 진짜 장애용으로 예약):
```ts
{ status: "needs_more_detail", message: "상황을 조금 더 자세히 입력해 주세요! 예: 언제, 어디서, 어떤 일이 있었는지 적어주세요" }

{ status: "no_reference_found", category: {...}, message: "관련 법률 정보를 아직 준비 중이에요. 대신 아래 상담 기관에 문의해보세요.", counselingOrgs: [...] }

{ status: "off_topic", message: "법률 관련 상황을 입력해주세요." }
```

진짜 장애 (Claude API 오류, DB 연결 실패, 구조화 출력 파싱 실패 재시도 후에도 실패) → `502`/`500` + `{ status: "error", message }`.

### 5.2 카테고리 탐색

- `app/category/[slug]/page.tsx`가 **Server Component에서 Drizzle로 직접 조회** — Route Handler를 거치지 않고, AI 호출도 없음. `law_references` + `counseling_organizations` + `category_coping_steps`를 카테고리 기준으로 join.
- 슬러그가 존재하지 않거나 콘텐츠가 0건이면 스펙에 명시된 문구 그대로 오류 상태 렌더링: `"정보를 가져오지 못했어요. 잠시 후 다시 시도해주세요."` + 재시도 버튼.

### 5.3 인증/기록

```
app/api/auth/[...nextauth]/route.ts   — Auth.js 핸들러 (signIn/signOut/session 등)
app/api/history/route.ts              — GET: 로그인 사용자의 상담 기록 목록
app/api/history/[id]/route.ts         — DELETE: 개별 기록 삭제 (소유권 검증 필수)
```

---

## 6. AI 연동 설계 (Anthropic Claude)

### 6.1 폴더 구조

```
lib/ai/
  types.ts     — Zod 스키마 (ClassificationSchema, GroundedAnswerSchema)
  client.ts    — Anthropic SDK 클라이언트 (요청 시점에 lazy init, 모듈 스코프에서 env 안 읽음)
  classify.ts  — 1단계 분류 로직
  ground.ts    — 2단계 근거 기반 생성 + 서버 검증 로직
```

### 6.2 Zod 스키마

```ts
// lib/ai/types.ts
import { z } from "zod";

export const ClassificationSchema = z.object({
  outcome: z.enum(["classified", "needs_more_detail", "off_topic"]),
  categorySlug: z.string().nullable(),
  reason: z.string(),
});

export const GroundedAnswerSchema = z.object({
  hasRelevantReference: z.boolean(),
  explanation: z.string(),
  copingSteps: z.array(z.string()).min(1).max(8),
  citedReferenceIds: z.array(z.string().uuid()),
});
```

### 6.3 Claude 구조화 출력 방식

Anthropic API는 OpenAI의 `response_format: json_schema`와 달리, **forced tool_choice(단일 tool 강제 호출)** 방식으로 구조화된 출력을 안정적으로 얻습니다. `zod-to-json-schema` 등으로 Zod 스키마를 JSON Schema로 변환해 tool의 `input_schema`로 사용합니다.

```ts
// lib/ai/classify.ts (개념 코드)
import Anthropic from "@anthropic-ai/sdk";
import { zodToJsonSchema } from "zod-to-json-schema";
import { ClassificationSchema } from "./types";

export async function classifySituation(situationText: string, categorySlugs: string[]) {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const schema = zodToJsonSchema(
    ClassificationSchema.extend({ categorySlug: z.enum(categorySlugs as [string, ...string[]]).nullable() })
  );

  const response = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 512,
    tools: [{ name: "classify", description: "사용자 상황을 카테고리로 분류", input_schema: schema }],
    tool_choice: { type: "tool", name: "classify" },
    messages: [{ role: "user", content: situationText }],
  });

  const toolUse = response.content.find((b) => b.type === "tool_use");
  return ClassificationSchema.parse(toolUse.input);
}
```

- **분류(1단계)**: `claude-haiku-4-5` (빠르고 저렴, 짧은 텍스트를 정해진 enum으로 분류하는 데 충분)
- **근거 기반 생성(2단계)**: `claude-sonnet-5` (자연스러운 한국어 설명 + "주어진 목록만 인용" 지시를 안정적으로 따르는 데 더 적합한 모델)
- **카테고리 enum은 매 요청마다 DB에서 동적으로 구성** — 시드 데이터에 카테고리를 추가해도 코드 수정 없이 분류기에 자동 반영되도록 하드코딩하지 않는다.

### 6.4 서버리스 운영 주의사항

- `app/api/analyze/route.ts`에 `export const runtime = "nodejs"` 명시 (Anthropic SDK는 Node 런타임 가정), `export const maxDuration`을 2단계 LLM 호출 + DB 조회를 감안해 넉넉히 설정.
- 구조화 출력 파싱(Zod) 실패 시 1회 재시도 후에도 실패하면 `status: "error"`로 우아하게 처리 (10대 사용자에게 500 에러 화면을 그대로 보여주지 않음).
- `citedReferenceIds` 불일치, `no_reference_found` 발생은 서버 로그로만 남기고(클라이언트에는 노출 안 함) 콘텐츠 보강 신호로 활용.

---

## 7. 프론트엔드 구조 (반응형 · 모바일 대응)

### 7.1 라우트

```
app/
  layout.tsx                    — 루트 레이아웃, 폰트/Tailwind 전역, 반응형 내비 분기
  page.tsx                      — 홈: SituationInput + CategoryGrid (Server Component가
                                   카테고리 조회, 입력 폼은 클라이언트 아일랜드)
  category/[slug]/page.tsx      — 카테고리 상세 (Server Component, AI 호출 없음)
  login/page.tsx
  signup/page.tsx
  my/history/page.tsx           — 로그인 필요, 상담 기록 목록 + 삭제
  api/
    analyze/route.ts
    auth/[...nextauth]/route.ts
    history/route.ts
    history/[id]/route.ts
```

**자유 텍스트 분석 흐름**: 별도 `/result` 페이지로 이동하지 않고 `/` 안에서 클라이언트 상태(`idle | loading | result | error`)로 처리한다. 채팅형 인터랙션에 더 가깝고, 결과 payload를 URL로 넘길 필요가 없다. 반면 카테고리 탐색은 북마크/공유 가능해야 하므로 실제 라우트(`/category/[slug]`)로 유지한다.

### 7.2 컴포넌트

```
components/
  SituationInput.tsx      — 텍스트 입력 + 제출, 로딩/에러 상태 관리
  AnalysisResult.tsx      — explanation + copingSteps + LawCitationCard 목록 +
                             CounselingOrgList 렌더링, needs_more_detail/
                             no_reference_found/off_topic/error 상태별 문구 분기
  LawCitationCard.tsx     — 법률명 + 조항번호(강조) + 쉬운 설명 + "출처 보기"
                             (lucide ExternalLink) 링크 — DB row 그대로 렌더링
  CounselingOrgList.tsx   — 기관명, 전화(lucide Phone, 모바일에서 tel: 링크), 웹사이트
  CategoryGrid.tsx        — 탭 가능한 카테고리 카드 그리드, lucide 아이콘
  CategoryCard.tsx
  MobileBottomNav.tsx     — 하단 고정 탭바 (홈/카테고리/마이), md:hidden
  DesktopSidebar.tsx      — 좌측 고정 사이드바, hidden md:flex
  ErrorState.tsx          — 공용 오류/재시도 컴포넌트
lib/
  icons.ts                — DB icon_name → lucide-react 컴포넌트 매핑 (미매칭 시
                             안전한 기본 아이콘으로 폴백, 이모지 폴백 금지)
```

### 7.3 모바일 vs 데스크톱 레이아웃 분기 (Tailwind)

- **내비게이션**: 모바일은 `fixed bottom-0 inset-x-0 md:hidden` 하단 탭바(엄지로 닿기 쉬운 위치), 데스크톱은 `hidden md:flex md:w-60 md:fixed md:inset-y-0` 좌측 사이드바 + `md:pl-60` 본문 밀기. 단순 리사이즈가 아니라 **패턴 자체를 다르게** 구성.
- **카테고리 그리드**: `grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5`
- **홈 구성**: 모바일은 입력창 → 카테고리 그리드 순으로 세로 스택(타이핑이 1차 행동이므로 입력창 우선), 데스크톱은 `flex md:flex-row`로 입력창(좌, 넓게)과 카테고리(우)를 한 화면에 동시 노출.
- **결과 카드**: 모바일은 `space-y-3`로 세로 스택, 데스크톱은 `md:grid md:grid-cols-2 md:gap-4`.
- **텍스트 입력창**: 모바일 `rows={4}`(화면 키보드 공간 고려), 데스크톱 `md:rows-6`.
- 이모지는 어디에도 쓰지 않으며, 로딩 스피너·오류 표시·외부 링크·전화 아이콘까지 전부 lucide-react.

---

## 8. 시드 데이터 계획

정확한 법률 콘텐츠는 AI가 요청 시점에 만들어내는 것이 아니라 **사람이 큐레이션하는 콘텐츠/운영 작업**입니다.

### 8.1 파일 구조

```
db/
  seed.ts                     — tsx db/seed.ts 로 로컬/CI에서 실행 (배포 시 자동 실행 금지)
  seed-data/
    categories.json
    law-references.json
    counseling-orgs.json
    category-coping-steps.json
```

### 8.2 Idempotent upsert

- `categories`: `ON CONFLICT (slug) DO UPDATE`
- `law_references`: `ON CONFLICT (statute_name, article_number) DO UPDATE`
- `counseling_organizations`: `ON CONFLICT (name_ko, phone) DO UPDATE` (또는 별도 슬러그 컬럼 추가)

재실행해도 중복 생성 없이 콘텐츠 수정만 반영되도록 한다.

### 8.3 1차 커버 범위 (기획서 명시 예시 기준)

- **학교폭력**: 학교폭력예방 및 대책에 관한 법률 주요 조항
- **전세사기**: 주택임대차보호법, 민법 임대차 관련 조항
- **개인정보침해**: 개인정보보호법 주요 조항

각 카테고리 최소 2~3개 법률 조항 + 최소 1개 이상 상담기관. **대한법률구조공단(132)**과 **청소년 법률지원센터**는 범용성이 높아 대부분 카테고리에 공통 태깅.

### 8.4 콘텐츠 성장 프로세스

`no_reference_found` 로그가 쌓이는 카테고리 = 콘텐츠 보강이 필요한 신호. 별도 대시보드 없이도 Vercel 로그 검색으로 우선순위를 정할 수 있다. 법률 콘텐츠는 가능하면 법조인 검수를 거쳐 `seed-data/*.json`에 반영 후 `db/seed.ts` 재실행.

---

## 9. 구현 단계 (Phase 1~4)

### Phase 1 — 기반: 스키마 + 시드 + AI 없는 카테고리 탐색
- Next.js + TS + Tailwind + lucide-react 스캐폴딩, Vercel 프로젝트 ↔ Neon 연결
- `lib/db/schema.ts` + `drizzle.config.ts`, `drizzle-kit push`
- `db/seed.ts` + `seed-data/*` (8장 1차 범위) 작성 및 실행
- `CategoryGrid`, `category/[slug]/page.tsx`, `LawCitationCard`, `CounselingOrgList` — AI 의존성 0으로 기능 4 전체 완성
- `MobileBottomNav` / `DesktopSidebar` 반응형 셸

### Phase 2 — 인증 + AI 분석 파이프라인
- Auth.js 설정 (Drizzle adapter, Credentials provider), `login`/`signup` 페이지
- `lib/ai/types.ts`, `classify.ts`, `ground.ts`, `client.ts`
- `app/api/analyze/route.ts` — ok/needs_more_detail/no_reference_found/off_topic/error 전 상태 구현
- `SituationInput` + `AnalysisResult` + `ErrorState`를 `app/page.tsx`에 연결
- 로그인 시 `consultations` 자동 저장 로직, `citedReferenceIds` 검증 로직을 의도적으로 이상한 입력으로 테스트

### Phase 3 — 마이페이지 · 모바일 폴리싱 · 콘텐츠 확장
- `/my/history` 목록/삭제, 소유권 검증
- 하단 탭바 safe-area(iOS 홈 인디케이터), 데스크톱 2단 레이아웃 다듬기
- Phase 2 실사용 로그의 `no_reference_found` 신호 기반 시드 데이터 확장
- `/api/analyze` 레이트 리밋 (비인증 공개 엔드포인트이자 호출당 비용 발생)
- 배려 있는 카피/접근성 점검 (대상이 스트레스 상황의 청소년일 수 있음 — 차분하고 안심시키는 문구)

### Phase 4 — Vercel 배포
- Vercel 환경변수 설정 (`DATABASE_URL`, `ANTHROPIC_API_KEY`, `AUTH_SECRET` 등, Preview/Production)
- `runtime`/`maxDuration` 프로덕션 지연시간 기준 재확인
- 카테고리 탐색 + 자유 텍스트 분석 + 로그인/기록 저장까지 전체 흐름 프로덕션 Neon 브랜치 대상 스모크 테스트
- (선택) 커스텀 도메인, `no_reference_found`/AI 인용 오류 로그 알림 설정

---

## 10. 프로젝트 폴더 구조 요약

```
app/
  layout.tsx
  page.tsx
  category/[slug]/page.tsx
  login/page.tsx
  signup/page.tsx
  my/history/page.tsx
  api/
    analyze/route.ts
    auth/[...nextauth]/route.ts
    history/route.ts
    history/[id]/route.ts
components/
  SituationInput.tsx
  AnalysisResult.tsx
  LawCitationCard.tsx
  CounselingOrgList.tsx
  CategoryGrid.tsx
  CategoryCard.tsx
  MobileBottomNav.tsx
  DesktopSidebar.tsx
  ErrorState.tsx
lib/
  db/
    schema.ts
    client.ts
  ai/
    types.ts
    client.ts
    classify.ts
    ground.ts
  icons.ts
  auth.ts               — Auth.js 설정
db/
  seed.ts
  seed-data/
    categories.json
    law-references.json
    counseling-orgs.json
    category-coping-steps.json
drizzle.config.ts
.env.example
```
