import Link from "next/link";
import { SITE_URL } from "@/lib/env";
import {
  resolveSectionTheme,
  sectionItemPath,
  sectionKindLabel,
  type Section,
  type SectionItemDetail,
  type SectionKind,
} from "@/lib/section";
import { buildSectionItemJsonLd } from "@/lib/section-seo";
import { sectionPath } from "@/lib/section-route";
import SkiThemePreview from "./SkiThemePreview";

type Feature = { title?: string; desc?: string };

function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

/** 板块内容详情：课程（courses）与案例（cases） */
export function SectionDetailView({
  section,
  locale,
  kind,
  item,
}: {
  section: Section;
  locale: string;
  kind: SectionKind;
  item: SectionItemDetail;
}) {
  const theme = resolveSectionTheme(section);
  const path = sectionItemPath(locale, section.slug, item.slug, kind) || "";
  const canonical = `${SITE_URL}${path}`;
  const jsonLd = buildSectionItemJsonLd(kind, item, section, canonical);
  const isCourse = kind === "courses";
  const features = Array.isArray(item.features) ? (item.features as Feature[]) : [];
  const results = Array.isArray(item.results) ? item.results : [];
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "首页",
        item: `${SITE_URL}${locale === "en" ? "/en" : "/"}`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: section.name,
        item: `${SITE_URL}${sectionPath(locale, section.slug)}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: sectionKindLabel(kind, locale),
        item: `${SITE_URL}${sectionPath(locale, section.slug, kind)}`,
      },
      { "@type": "ListItem", position: 4, name: item.title, item: canonical },
    ],
  };

  return (
    <main className="section-page" data-ski-theme={theme}>
      <SkiThemePreview />
      <article className="ski-detail">
        <Link className="ski-back" href={sectionPath(locale, section.slug, kind)}>
          ← {section.name} · {sectionKindLabel(kind, locale)}
        </Link>
        <header className="ski-detail-head">
          <h1>{item.title}</h1>
          {isCourse ? (
            <>
              {item.tagline ? <p className="ski-detail-lead">{item.tagline}</p> : null}
              <p className="ski-detail-price">
                {item.price != null
                  ? `¥${item.price}${item.priceUnit ? ` / ${item.priceUnit}` : ""}`
                  : "咨询报价"}
              </p>
            </>
          ) : item.excerpt ? (
            <p className="ski-detail-lead">{item.excerpt}</p>
          ) : null}
        </header>

        {isCourse ? (
          <>
            {features.length > 0 ? (
              <ul className="ski-feature-list">
                {features.map((f, i) => (
                  <li key={i}>
                    <strong>{f.title}</strong>
                    {f.desc ? <span>{f.desc}</span> : null}
                  </li>
                ))}
              </ul>
            ) : null}
            {item.content ? (
              <div
                className="ski-detail-body"
                dangerouslySetInnerHTML={{ __html: item.content }}
              />
            ) : null}
            <div className="ski-detail-actions">
              <Link className="ski-btn" href={`${sectionPath(locale, section.slug)}#lead`}>
                预约咨询
              </Link>
            </div>
          </>
        ) : (
          <>
            {item.challenge ? (
              <section className="ski-detail-section">
                <h2>遇到的问题</h2>
                <p>{item.challenge}</p>
              </section>
            ) : null}
            {item.solution ? (
              <section className="ski-detail-section">
                <h2>怎么解决</h2>
                <p>{item.solution}</p>
              </section>
            ) : null}
            {results.length > 0 ? (
              <section className="ski-detail-section">
                <h2>结果</h2>
                <ul className="ski-result-list">
                  {results.map((r, i) => (
                    <li key={i}>
                      <span>{r.label}</span>
                      <strong>{r.value}</strong>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {item.testimonial ? (
              <blockquote className="ski-detail-quote">
                {item.testimonial}
                {item.testimonialAuthor ? <footer>— {item.testimonialAuthor}</footer> : null}
              </blockquote>
            ) : null}
          </>
        )}
        <nav className="ski-detail-nav">
          <Link href={sectionPath(locale, section.slug, kind)}>
            ← 返回全部{sectionKindLabel(kind, locale)}
          </Link>
          <Link href={sectionPath(locale, section.slug, isCourse ? "cases" : "courses")}>
            {isCourse ? "看看教学案例 →" : "了解课程 →"}
          </Link>
        </nav>
      </article>
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      <JsonLd data={breadcrumb} />
    </main>
  );
}
