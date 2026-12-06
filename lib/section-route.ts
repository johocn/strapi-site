import { DEFAULT_LOCALE, normalizeLocale } from "@/lib/i18n";
import { isSectionKind, type SectionKind } from "@/lib/section";

export type SectionRoute = {
  /** 解析后的站点语言 */
  locale: string;
  sectionSlug: string;
  /** 板块内列表类型；null = 板块首页 */
  kind: SectionKind | null;
  /** 详情 slug；仅 kind 为 courses / cases 时可能非空 */
  slug: string | null;
};

/**
 * 首段兼任解析（根路径动态段只能有一个，`(default)/[section]` 会与 `[locale]` 冲突）：
 * - 首段命中支持语言（en）→ /{locale}/{section}[/{kind}[/{slug}]]
 * - 首段未命中语言 → /{section}[/{kind}[/{slug}]]
 * 无法解析（类型段非法、层级过深）返回 null，由调用方 notFound。
 */
export function parseSectionRoute(segments: string[]): SectionRoute | null {
  if (segments.length === 0) return null;
  const prefixed = normalizeLocale(segments[0]);
  const start = prefixed ? 1 : 0;
  const sectionSlug = segments[start];
  if (!sectionSlug) return null;

  const rest = segments.slice(start + 1);
  const locale = prefixed ?? DEFAULT_LOCALE;
  if (rest.length === 0) return { locale, sectionSlug, kind: null, slug: null };
  if (!isSectionKind(rest[0])) return null;

  const kind = rest[0];
  if (rest.length === 1) return { locale, sectionSlug, kind, slug: null };
  if (rest.length === 2 && rest[1]) return { locale, sectionSlug, kind, slug: rest[1] };
  return null;
}

/** 板块内路径（默认语言无前缀，en 加 /en） */
export function sectionPath(locale: string, sectionSlug: string, kind?: SectionKind | null): string {
  const base = `/${sectionSlug}${kind ? `/${kind}` : ""}`;
  return normalizeLocale(locale) === "en" ? `/en${base}` : base;
}
