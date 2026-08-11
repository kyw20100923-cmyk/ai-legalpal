import {
  pgTable,
  text,
  uuid,
  integer,
  boolean,
  timestamp,
  jsonb,
  primaryKey,
  unique,
} from "drizzle-orm/pg-core";

// ── 법률 카테고리 ────────────────────────────────────────────────
export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(), // 'school-violence', 'jeonse-fraud'
  nameKo: text("name_ko").notNull(), // '학교폭력'
  descriptionKo: text("description_ko"),
  iconName: text("icon_name").notNull(), // lucide-react 컴포넌트 이름
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ── 큐레이션된 법률 조항 (AI가 이 목록만 인용하도록 제한) ───────────
export const lawReferences = pgTable(
  "law_references",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    statuteName: text("statute_name").notNull(), // '민법'
    articleNumber: text("article_number").notNull(), // '제750조'
    plainSummaryKo: text("plain_summary_ko").notNull(),
    officialTextKo: text("official_text_ko"),
    sourceUrl: text("source_url").notNull(), // law.go.kr 등
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [unique().on(t.statuteName, t.articleNumber)],
);

export const lawReferenceCategories = pgTable(
  "law_reference_categories",
  {
    lawReferenceId: uuid("law_reference_id")
      .notNull()
      .references(() => lawReferences.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.lawReferenceId, t.categoryId] })],
);

// ── 무료 법률 상담 기관 ─────────────────────────────────────────
export const counselingOrganizations = pgTable("counseling_organizations", {
  id: uuid("id").primaryKey().defaultRandom(),
  nameKo: text("name_ko").notNull(), // '대한법률구조공단'
  phone: text("phone"), // '132'
  websiteUrl: text("website_url"),
  descriptionKo: text("description_ko"),
  isFree: boolean("is_free").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const counselingOrgCategories = pgTable(
  "counseling_org_categories",
  {
    counselingOrgId: uuid("counseling_org_id")
      .notNull()
      .references(() => counselingOrganizations.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.counselingOrgId, t.categoryId] })],
);

// ── 카테고리 탐색용 사전 작성 대처 단계 (AI 호출 없이 즉시 표시) ────
export const categoryCopingSteps = pgTable("category_coping_steps", {
  id: uuid("id").primaryKey().defaultRandom(),
  categoryId: uuid("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "cascade" }),
  stepOrder: integer("step_order").notNull(),
  stepTextKo: text("step_text_ko").notNull(),
});

// ── 인증 (Auth.js Drizzle Adapter 표준 스키마) ──────────────────
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: timestamp("email_verified"),
  passwordHash: text("password_hash"), // Credentials 로그인용, OAuth만 쓰는 유저는 null
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })],
);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires").notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires").notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

// ── 상담 기록 (로그인 사용자만 저장) ─────────────────────────────
export const consultations = pgTable("consultations", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  inputText: text("input_text").notNull(),
  detectedCategoryId: uuid("detected_category_id").references(
    () => categories.id,
  ),
  aiResponseJson: jsonb("ai_response_json").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
