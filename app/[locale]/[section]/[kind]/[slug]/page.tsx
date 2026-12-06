import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { alternateLocaleSegments } from "@/lib/i18n";
import {
  getSection,
  getSectionItemDetail,
  listSectionContent,
  listSections,
  type SectionKind,
} from "@/lib/section";
import { buildSectionItemMetadata } from "@/lib/section-seo";
import { parseSectionRoute } from "@/lib/section-route";
import { SectionDetailView } from "@/components/views/SectionDetailView";

/** 仅这两类内容有板块内详情页 */
const DETAIL_KINDS: SectionKind[] = ["courses", "cases"];

/** 四段详情：/{locale}/{section}/{kind}/{slug}，如 /en/ski/courses/ski-intro-2h */
export async function generateStaticParams() {
  const params: { locale: string; section: string; kind: string; slug: string }[] = [];
  for (const { locale } of alternateLocaleSegments()) {
    for (const section of await listSections(locale)) {
      for (const kind of DETAIL_KINDS) {
        const items = await listSectionContent(kind, section.slug, locale);
        for (const item of items) {
          params.push({ locale, section: section.slug, kind, slug: item.slug });
        }
      }
    }
  }
  if (params.length === 0) {
    params.push({ locale: "en", section: "__missing__", kind: "courses", slug: "__missing__" });
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; section: string; kind: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: first, section: second, kind: third, slug: fourth } = await params;
  const route = parseSectionRoute([first, second, third, fourth]);
  if (!route || !route.kind || !route.slug || !DETAIL_KINDS.includes(route.kind)) return {};
  const section = await getSection(route.sectionSlug, route.locale);
  if (!section) return {};
  const item = await getSectionItemDetail(route.kind, section.slug, route.slug, route.locale);
  if (!item) return {};
  return buildSectionItemMetadata(section, route.locale, route.kind, item);
}

export default async function SectionItemPage({
  params,
}: {
  params: Promise<{ locale: string; section: string; kind: string; slug: string }>;
}) {
  const { locale: first, section: second, kind: third, slug: fourth } = await params;
  const route = parseSectionRoute([first, second, third, fourth]);
  if (!route || !route.kind || !route.slug || !DETAIL_KINDS.includes(route.kind)) notFound();

  const section = await getSection(route.sectionSlug, route.locale);
  if (!section) notFound();

  const item = await getSectionItemDetail(route.kind, section.slug, route.slug, route.locale);
  if (!item) notFound();

  return (
    <SectionDetailView section={section} locale={route.locale} kind={route.kind} item={item} />
  );
}
