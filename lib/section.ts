import { API_ROOT } from "@/lib/env";

/**
 * 业务板块前台数据层（公开接口）。
 *
 * 数据源：
 * - GET /sections?locale=           板块列表
 * - GET /sections/{slug}?locale=    板块详情（含七类已发布内容计数与 content 配置）
 * - GET /geo-articles|/articles|/products|/cases|/faqs?section=  板块内内容
 */

export type SectionKind = "guides" | "blog" | "courses" | "cases";

export type SectionThemeConfig = { mode?: "inherit" | "custom"; theme?: string };

export type SectionHero = {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  primaryCta?: { label?: string; href?: string };
  secondaryCta?: { label?: string; href?: string };
};

export type SectionBoardType = { name?: string; tag?: string; desc?: string };
export type SectionVenue = { code?: string; name?: string; desc?: string; tag?: string };
export type SectionContact = {
  phone?: string;
  wechat?: string;
  wechatQr?: string;
  address?: string;
  note?: string;
};

export type SectionContent = {
  hero?: SectionHero;
  boardTypes?: SectionBoardType[];
  venues?: SectionVenue[];
  contact?: SectionContact;
};

export type Section = {
  id: number;
  documentId: string;
  name: string;
  slug: string;
  description?: string;
  seoTitle?: string;
  seoDescription?: string;
  themeConfig?: SectionThemeConfig;
  content?: SectionContent;
  icon?: { url?: string } | null;
  cover?: { url?: string } | null;
  order?: number;
  updatedAt?: string;
  /** 七类已发布内容计数，键为模型名：article / geo-article / tutorial / faq / product / download / case */
  counts?: Record<string, number>;
};

export type SectionItem = {
  id: number;
  documentId?: string;
  title: string;
  slug: string;
  excerpt?: string;
  publishedAt?: string;
  coverImage?: any;
  price?: number | string | null;
  priceRange?: string;
  priceUnit?: string;
  features?: unknown;
  testimonial?: string;
  clientName?: string;
  question?: string;
  answer?: string;
};

export type SectionItemDetail = SectionItem & {
  content?: string;
  tagline?: string;
  challenge?: string;
  solution?: string;
  results?: { label?: string; value?: string }[];
  testimonialAuthor?: string;
  seoTitle?: string;
  seoDescription?: string;
  allowIndex?: boolean;
  currency?: string;
  availability?: string;
};

export type SectionFaq = { question: string; answer: string };

export const SECTION_KINDS: SectionKind[] = ["guides", "blog", "courses", "cases"];

export const SECTION_KIND_META: Record<
  SectionKind,
  { endpoint: string; countKey: string; zh: string; en: string }
> = {
  guides: { endpoint: "/geo-articles", countKey: "geo-article", zh: "攻略指南", en: "Guides" },
  blog: { endpoint: "/articles", countKey: "article", zh: "资讯文章", en: "Blog" },
  courses: { endpoint: "/products", countKey: "product", zh: "课程", en: "Courses" },
  cases: { endpoint: "/cases", countKey: "case", zh: "教学案例", en: "Cases" },
};

/** 独立详情路由（不带板块前缀）；courses / cases 走 /{section}/{kind}/{slug} */
const DETAIL_ROUTE: Partial<Record<SectionKind, string>> = {
  guides: "/geo-article",
  blog: "/articles",
};

export function isSectionKind(value: string | undefined): value is SectionKind {
  return !!value && (SECTION_KINDS as string[]).includes(value);
}

export function sectionKindLabel(kind: SectionKind, locale: string): string {
  const meta = SECTION_KIND_META[kind];
  return locale === "en" ? meta.en : meta.zh;
}

export function sectionCount(section: Section, kind: SectionKind): number {
  return Number(section.counts?.[SECTION_KIND_META[kind].countKey] ?? 0);
}

/** 板块内内容的详情链接（无对应详情页时返回 null） */
export function sectionItemPath(
  locale: string,
  sectionSlug: string,
  slug: string,
  kind: SectionKind
): string | null {
  const prefix =
    kind === "courses" || kind === "cases" ? `/${sectionSlug}/${kind}` : DETAIL_ROUTE[kind];
  if (!prefix) return null;
  const base = `${prefix}/${encodeURIComponent(slug)}`;
  return locale === "en" ? `/en${base}` : base;
}

/** 主题解析：custom 用板块主题，inherit 用站点默认（当前由调用方传 amber） */
export function resolveSectionTheme(section: Section, siteDefault = "amber"): string {
  const cfg = section.themeConfig || {};
  return cfg.mode === "custom" && cfg.theme ? cfg.theme : siteDefault;
}

async function getJson(url: string): Promise<any | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function normalizeItem(raw: any): SectionItem | null {
  const slug = String(raw?.slug ?? "").trim();
  if (!slug) return null;
  return {
    id: Number(raw?.id ?? 0),
    documentId: raw?.documentId,
    title: String(raw?.title ?? raw?.name ?? raw?.question ?? slug),
    slug,
    excerpt: raw?.excerpt ?? raw?.summary ?? raw?.metaDescription ?? raw?.description ?? undefined,
    publishedAt: raw?.publishedAt,
    coverImage: raw?.coverImage,
    price: raw?.price ?? undefined,
    priceRange: raw?.priceRange ?? undefined,
    priceUnit: raw?.priceUnit ?? undefined,
    features: raw?.features ?? undefined,
    testimonial: raw?.testimonial ?? undefined,
    clientName: raw?.clientName ?? undefined,
    question: raw?.question ?? undefined,
    answer: raw?.answer ?? undefined,
  };
}

export async function listSections(locale: string): Promise<Section[]> {
  const data = await getJson(`${API_ROOT}/sections?locale=${encodeURIComponent(locale)}`);
  const list = Array.isArray(data) ? data : data?.results ?? [];
  return list.filter((s: any) => s?.slug);
}

export async function getSection(slug: string, locale: string): Promise<Section | null> {
  if (!slug) return null;
  const data = await getJson(
    `${API_ROOT}/sections/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`
  );
  if (!data || !data.slug) return null;
  return data as Section;
}

export async function listSectionContent(
  kind: SectionKind,
  sectionSlug: string,
  locale: string,
  pageSize = 60
): Promise<SectionItem[]> {
  const { endpoint } = SECTION_KIND_META[kind];
  const data = await getJson(
    `${API_ROOT}${endpoint}?section=${encodeURIComponent(sectionSlug)}&locale=${encodeURIComponent(locale)}&pageSize=${pageSize}`
  );
  const list = Array.isArray(data) ? data : data?.results ?? [];
  return list.map(normalizeItem).filter(Boolean) as SectionItem[];
}

/** 板块内容详情：仅 courses / cases 使用，且校验内容确实属于该板块 */
export async function getSectionItemDetail(
  kind: SectionKind,
  sectionSlug: string,
  slug: string,
  locale: string
): Promise<SectionItemDetail | null> {
  if (kind !== "courses" && kind !== "cases") return null;
  const { endpoint } = SECTION_KIND_META[kind];
  const [data, listed] = await Promise.all([
    getJson(`${API_ROOT}${endpoint}/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`),
    listSectionContent(kind, sectionSlug, locale),
  ]);
  const item = normalizeItem(data);
  if (!item || !listed.some((entry) => entry.slug === item.slug)) return null;
  return {
    ...item,
    content: data?.content ?? undefined,
    tagline: data?.tagline ?? undefined,
    challenge: data?.challenge ?? undefined,
    solution: data?.solution ?? undefined,
    results: Array.isArray(data?.results) ? data.results : undefined,
    testimonialAuthor: data?.testimonialAuthor ?? undefined,
    seoTitle: data?.seoTitle ?? undefined,
    seoDescription: data?.seoDescription ?? undefined,
    allowIndex: data?.allowIndex,
    currency: data?.currency ?? undefined,
    availability: data?.availability ?? undefined,
  };
}

/** 板块首页聚合：各类型取前 N 条 */
export async function listSectionHighlights(
  sectionSlug: string,
  locale: string,
  limit = 6
): Promise<{ kind: SectionKind; items: SectionItem[] }[]> {
  return Promise.all(
    SECTION_KINDS.map(async (kind) => ({
      kind,
      items: await listSectionContent(kind, sectionSlug, locale, limit),
    }))
  );
}

/** 板块问答：仅取已发布，默认 8 条 */
export async function listSectionFaqs(
  sectionSlug: string,
  locale: string,
  limit = 8
): Promise<SectionFaq[]> {
  const data = await getJson(
    `${API_ROOT}/faqs?section=${encodeURIComponent(sectionSlug)}&locale=${encodeURIComponent(locale)}&pageSize=${limit}`
  );
  const list = Array.isArray(data) ? data : data?.results ?? [];
  return list
    .map((raw: any) => ({
      question: String(raw?.question ?? "").trim(),
      answer: String(raw?.answer ?? "").trim(),
    }))
    .filter((f: SectionFaq) => f.question && f.answer);
}
