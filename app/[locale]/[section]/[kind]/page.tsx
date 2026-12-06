import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DEFAULT_LOCALE, alternateLocaleSegments } from "@/lib/i18n";
import { SITE_URL } from "@/lib/env";
import {
  SECTION_KINDS,
  getSection,
  getSectionItemDetail,
  listSectionContent,
  listSections,
  sectionKindLabel,
  type SectionKind,
} from "@/lib/section";
import { buildSectionItemMetadata } from "@/lib/section-seo";
import { parseSectionRoute, sectionPath } from "@/lib/section-route";
import { SectionDetailView } from "@/components/views/SectionDetailView";
import { SectionListView } from "@/components/views/SectionView";

/** 仅这两类内容有板块内详情页 */
const DETAIL_KINDS: SectionKind[] = ["courses", "cases"];

/**
 * 三段路由，首段兼任语言/板块：
 * - /{locale}/{section}/{kind}   如 /en/ski/guides（备选语言列表）
 * - /{section}/{kind}/{slug}     如 /ski/courses/ski-intro-2h（默认语言详情）
 */
export async function generateStaticParams() {
  const params: { locale: string; section: string; kind: string }[] = [];

  for (const { locale } of alternateLocaleSegments()) {
    for (const section of await listSections(locale)) {
      for (const kind of SECTION_KINDS) params.push({ locale, section: section.slug, kind });
    }
  }

  for (const section of await listSections(DEFAULT_LOCALE)) {
    for (const kind of DETAIL_KINDS) {
      const items = await listSectionContent(kind, section.slug, DEFAULT_LOCALE);
      for (const item of items) params.push({ locale: section.slug, section: kind, kind: item.slug });
    }
  }

  if (params.length === 0) params.push({ locale: "en", section: "__missing__", kind: "guides" });
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; section: string; kind: string }>;
}): Promise<Metadata> {
  const { locale: first, section: second, kind: third } = await params;
  const route = parseSectionRoute([first, second, third]);
  if (!route || !route.kind) return {};
  const section = await getSection(route.sectionSlug, route.locale);
  if (!section) return {};

  if (route.slug) {
    const item = await getSectionItemDetail(route.kind, section.slug, route.slug, route.locale);
    if (!item) return {};
    return buildSectionItemMetadata(section, route.locale, route.kind, item);
  }

  const items = await listSectionContent(route.kind, section.slug, route.locale);
  return {
    title: `${sectionKindLabel(route.kind, route.locale)} · ${section.name} | joho.cn`,
    description: section.seoDescription || section.description || undefined,
    alternates: {
      canonical: `${SITE_URL}${sectionPath(route.locale, section.slug, route.kind)}`,
    },
    robots: items.length === 0 ? { index: false, follow: false } : undefined,
  };
}

export default async function SectionKindPage({
  params,
}: {
  params: Promise<{ locale: string; section: string; kind: string }>;
}) {
  const { locale: first, section: second, kind: third } = await params;
  const route = parseSectionRoute([first, second, third]);
  if (!route || !route.kind) notFound();

  const section = await getSection(route.sectionSlug, route.locale);
  if (!section) notFound();

  if (route.slug) {
    if (!DETAIL_KINDS.includes(route.kind)) notFound();
    const item = await getSectionItemDetail(route.kind, section.slug, route.slug, route.locale);
    if (!item) notFound();
    return (
      <SectionDetailView
        section={section}
        locale={route.locale}
        kind={route.kind}
        item={item}
      />
    );
  }

  const items = await listSectionContent(route.kind, section.slug, route.locale);
  return (
    <SectionListView section={section} locale={route.locale} kind={route.kind} items={items} />
  );
}
