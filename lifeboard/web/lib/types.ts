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
  char_count: number | null;
  url: string | null;
  summary: string;
  help: string | null;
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
  featured: boolean;
  has_primary_site: boolean;
  signature_article?: {
    id: string;
    title: string;
    url: string | null;
    char_count: number | null;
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
  char_count: number | null;
  topic: string | null;
  url: string | null;
  summary: string;
  help: string | null;
  annotation?: {
    dilemmas: ArticleDilemma[];
    help: string | null;
    summary: string;
    reason: string;
  };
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
