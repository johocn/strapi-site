/** 板块页结构化数据生成（与 lib/geo-seo.ts 同层） */

import type { Metadata } from "next";
import { SITE_URL } from "@/lib/env";
import {
  sectionItemPath,
  sectionKindLabel,
  type Section,
  type SectionItemDetail,
  type SectionKind,
} from "@/lib/section";
import { sectionPath } from "@/lib/section-route";

function stripHtml(input: string): string {
  return String(input || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const AVAILABILITY: Record<string, string> = {
  in_stock: "https://schema.org/InStock",
  out_of_stock: "https://schema.org/OutOfStock",
  pre_order: "https://schema.org/PreOrder",
};

/** 课程输出 Product + Offer，案例输出 Article；信息不足返回 null */
export function buildSectionItemJsonLd(
  kind: SectionKind,
  item: SectionItemDetail,
  section: Section,
  url: string
): Record<string, unknown> | null {
  if (kind === "courses") {
    const price = item.price == null ? null : Number(item.price);
    if (price === null || !Number.isFinite(price)) return null;
    return {
      "@context": "https://schema.org",
      "@type": "Product",
      name: item.title,
      description: stripHtml(item.excerpt || item.seoDescription || ""),
      brand: { "@type": "Organization", name: section.name },
      offers: {
        "@type": "Offer",
        price: price.toFixed(2),
        priceCurrency: item.currency || "CNY",
        availability: AVAILABILITY[String(item.availability || "in_stock")] || AVAILABILITY.in_stock,
        url,
      },
    };
  }

  if (kind === "cases") {
    return {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: item.title,
      description: stripHtml(item.excerpt || item.seoDescription || ""),
      articleSection: section.name,
      mainEntityOfPage: url,
      publisher: { "@type": "Organization", name: section.name },
    };
  }

  return null;
}

/** 板块首页 / 列表页 metadata（含 canonical 与分享信息） */
export function buildSectionMetadata(
  section: Section,
  locale: string,
  kind?: SectionKind | null,
  indexable = true
): Metadata {
  const path = sectionPath(locale, section.slug, kind || null);
  const url = `${SITE_URL}${path}`;
  const title = kind
    ? `${sectionKindLabel(kind, locale)} · ${section.name} | joho.cn`
    : section.seoTitle || `${section.name} | joho.cn`;
  const description =
    section.seoDescription || section.description || undefined;
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: indexable ? undefined : { index: false, follow: false },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: "joho.cn",
      locale: locale === "en" ? "en_US" : "zh_CN",
    },
  };
}

/** 板块内容详情页 metadata */
export function buildSectionItemMetadata(
  section: Section,
  locale: string,
  kind: SectionKind,
  item: SectionItemDetail
): Metadata {
  const path = sectionItemPath(locale, section.slug, item.slug, kind);
  const url = path ? `${SITE_URL}${path}` : undefined;
  const title = item.seoTitle || `${item.title} · ${section.name} | joho.cn`;
  const description =
    item.seoDescription || item.excerpt || section.seoDescription || section.description || undefined;
  return {
    title,
    description,
    alternates: path ? { canonical: `${SITE_URL}${path}` } : undefined,
    robots: item.allowIndex === false ? { index: false, follow: false } : undefined,
    openGraph: {
      title,
      description,
      url,
      type: kind === "cases" ? "article" : "website",
      siteName: "joho.cn",
      locale: locale === "en" ? "en_US" : "zh_CN",
    },
  };
}

/**
 * FAQPage：仅输出页面真实展示的问答。
 * - 纯文本（去标签）
 * - 空问题/空答案丢弃，按问题去重
 * - 无有效条目返回 null，调用方不渲染 script
 */
export function buildFaqJsonLd(
  faqs: { question: string; answer: string }[]
): Record<string, unknown> | null {
  const seen = new Set<string>();
  const entities = faqs
    .map((f) => ({ question: stripHtml(f.question), answer: stripHtml(f.answer) }))
    .filter((f) => f.question && f.answer)
    .filter((f) => (seen.has(f.question) ? false : (seen.add(f.question), true)))
    .map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    }));

  if (entities.length === 0) return null;
  return { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: entities };
}
