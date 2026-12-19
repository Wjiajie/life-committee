export type Dilemma = {
  id: string;
  name: string;
  example: string;
};

export type DilemmaGroup = {
  id: string;
  name: string;
  dilemmas: Dilemma[];
};

export type DilemmasData = {
  version?: number;
  decided?: string;
  note?: string;
  aliases?: Record<string, string>;
  groups: DilemmaGroup[];
};

export type TagDef = {
  id: string;
  name: string;
  category: string;
  description: string;
  dilemma_ids: string[];
  article_count: number;
  author_count: number;
};

export type DatePrecision = "day" | "month" | "year" | "unknown";
export type DateStatus = "verified" | "year_only" | "undated";

export type MarkDef = {
  glyph: string;
  kind: string;
  size: string;
  gap_deg: number;
  start_deg: number;
  stroke_scale: number;
  rotate_deg: number;
};

export type PrimarySite = {
  url: string;
  label: string;
};

export type RelatedMember = {
  id: string;
  relation: string;
};

export type ArticleDilemma = {
  id: string;
  weight: "primary" | "secondary" | string;
  reason: string;
};

export type AuthorArticle = {
  id: string;
  title: string;
  year: string | null;
  published_at: string | null;
  date_precision: DatePrecision;
  date_status: DateStatus;
  date_note: string | null;
  char_count: number | null;
  est_minutes: number | null;
  url: string | null;
  summary: string;
  help: string | null;
  mental_models: string[];
  decision_scenarios: string[];
  tags: string[];
  dilemmas: ArticleDilemma[];
};

export type Author = {
  id: string;
  catalog_no?: number;
  name: string;
  name_en: string | null;
  kind: string;
  article_count: number;
  avatar?: string | null;
  mark: MarkDef;
  role: string;
  bio: string;
  lens: string[];
  when_to_consult: string;
  quote_hook: string;
  primary_dilemmas: string[];
  primary_site: PrimarySite | null;
  signature_article_id: string | null;
  featured: boolean;
  related: RelatedMember[];
  articles: AuthorArticle[];
};

/** 供列表、首页随机翻阅与卡片使用的精简委员结构 */
export type MemberCardItem = {
  id: string;
  catalog_no?: number;
  name: string;
  name_en: string | null;
  kind: string;
  article_count: number;
  avatar: string | null;
  mark: MarkDef;
  role: string;
  lens: string[];
  when_to_consult: string;
  quote_hook: string;
  primary_dilemmas: string[];
  tags: string[];
  latest_published_at: string | null;
  featured: boolean;
  has_primary_site: boolean;
  signature_article?: {
    id: string;
    title: string;
    url: string | null;
    published_at: string | null;
    date_status: DateStatus;
    char_count: number | null;
    est_minutes: number | null;
    mental_models: string[];
    summary: string;
  } | null;
};

/** 供人物志页「思想近邻」使用的极简卡片结构（减小静态 HTML 体积） */
export type MemberMiniCard = Pick<
  MemberCardItem,
  | "id"
  | "catalog_no"
  | "name"
  | "name_en"
  | "kind"
  | "article_count"
  | "avatar"
  | "mark"
  | "role"
  | "quote_hook"
  | "primary_dilemmas"
>;

export type ArticleRow = {
  id: string;
  title: string;
  author_ids: string[];
  year: string | null;
  published_at: string | null;
  date_precision: DatePrecision;
  date_status: DateStatus;
  date_note: string | null;
  char_count: number | null;
  est_minutes: number | null;
  topic: string | null;
  url: string | null;
  summary: string;
  help: string | null;
  mental_models: string[];
  decision_scenarios: string[];
  tags: string[];
  annotation?: {
    dilemmas: ArticleDilemma[];
    help: string | null;
    summary: string;
    mental_models?: string[];
    decision_scenarios?: string[];
    tags?: string[];
    reason: string;
  };
};

/** 供文章时间线客户端组件消费的轻量结构 */
export type ArticleTimelineItem = {
  id: string;
  title: string;
  author_ids: string[];
  published_at: string | null;
  date_status: DateStatus;
  date_note: string | null;
  est_minutes: number | null;
  char_count: number | null;
  url: string | null;
  summary: string;
  help: string | null;
  mental_models: string[];
  decision_scenarios: string[];
  tags: string[];
  dilemma_ids: string[];
  is_signature: boolean;
};

export type SavedMemberEntry = {
  id: string;
  savedAt: string;
};

export type SavedState = {
  version: 2;
  members: SavedMemberEntry[];
  readArticles: string[];
  note: string;
};
