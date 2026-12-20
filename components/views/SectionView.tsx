import Link from "next/link";
import {
  SECTION_KINDS,
  SECTION_KIND_META,
  resolveSectionTheme,
  sectionCount,
  sectionItemPath,
  sectionKindLabel,
  type Section,
  type SectionFaq,
  type SectionItem,
  type SectionKind,
} from "@/lib/section";
import { buildFaqJsonLd } from "@/lib/section-seo";
import { sectionPath } from "@/lib/section-route";
import SkiThemePreview from "./SkiThemePreview";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

const DEFAULT_HERO = {
  eyebrow: "JOYOGO SKI ACADEMY",
  title: "吉林市新手滑雪，第一次就学会停住",
  subtitle: "零基础小班教学，松花湖 / 北大湖 / 五家山",
  primaryCta: { label: "预约咨询", href: "#lead" },
  secondaryCta: { label: "查看选板型", href: "#types" },
};

const DEFAULT_BOARD_TYPES = [
  { name: "双板", tag: "入门简单，上手慢", desc: "两只板更稳，第一节课就能自己刹车。" },
  { name: "单板", tag: "入门难，上手快", desc: "先学侧向站姿与横滑，再谈换刃。" },
];

const DEFAULT_VENUES = [
  { code: "A", name: "松花湖", desc: "初级道独立，配套成熟，距市区较近。", tag: "适合首课" },
  { code: "B", name: "北大湖", desc: "雪质好、中高级道多，新手建议错峰。", tag: "需错峰" },
  { code: "C", name: "五家山", desc: "相对小众、人流少，适合怕拥挤的初学者。", tag: "人流少" },
];

const DEFAULT_CONTACT = { note: "价格随班型与场地不同，客服先说明全含范围" };

function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

function formatDate(value?: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

function ItemCard({
  item,
  kind,
  locale,
  sectionSlug,
}: {
  item: SectionItem;
  kind: SectionKind;
  locale: string;
  sectionSlug: string;
}) {
  const href = sectionItemPath(locale, sectionSlug, item.slug, kind);
  const price = item.price ?? item.priceRange;
  const date = formatDate(item.publishedAt);
  const body = (
    <>
      <h3>{item.title}</h3>
      {kind === "courses" ? (
        <>
          <p className="ski-price">
            {price ? `${price}${item.priceUnit ? ` / ${item.priceUnit}` : ""}` : "咨询报价"}
          </p>
          {item.excerpt ? <p className="ski-card-desc">{item.excerpt}</p> : null}
        </>
      ) : null}
      {kind === "cases" ? (
        <>
          {item.testimonial ? <blockquote className="ski-quote">{item.testimonial}</blockquote> : null}
          {item.clientName ? <p className="ski-meta">{item.clientName}</p> : null}
        </>
      ) : null}
      {kind === "guides" || kind === "blog" ? (
        <>
          {item.excerpt ? <p>{item.excerpt}</p> : null}
          {date ? <p className="ski-meta">{date}</p> : null}
        </>
      ) : null}
    </>
  );
  return <li className="ski-card">{href ? <Link href={href}>{body}</Link> : body}</li>;
}

function ItemList({
  items,
  kind,
  locale,
  sectionSlug,
}: {
  items: SectionItem[];
  kind: SectionKind;
  locale: string;
  sectionSlug: string;
}) {
  if (items.length === 0) return <p className="ski-empty">暂无内容</p>;
  return (
    <ul className="ski-grid">
      {items.map((item) => (
        <ItemCard
          key={item.id || item.slug}
          item={item}
          kind={kind}
          locale={locale}
          sectionSlug={sectionSlug}
        />
      ))}
    </ul>
  );
}

function ModuleHead({ title, href }: { title: string; href: string }) {
  return (
    <div className="ski-block-head">
      <h2>{title}</h2>
      <Link className="ski-more" href={href}>
        查看全部 →
      </Link>
    </div>
  );
}

type SectionCommonProps = { section: Section; locale: string };

/** 板块首页：九模块 + ItemList + FAQPage */
export function SectionHomeView({
  section,
  locale,
  highlights,
  faqs,
}: SectionCommonProps & {
  highlights: { kind: SectionKind; items: SectionItem[] }[];
  faqs: SectionFaq[];
}) {
  const theme = resolveSectionTheme(section);
  const content = section.content || {};
  const hero = { ...DEFAULT_HERO, ...(content.hero || {}) };
  const boardTypes = content.boardTypes?.length ? content.boardTypes : DEFAULT_BOARD_TYPES;
  const venues = content.venues?.length ? content.venues : DEFAULT_VENUES;
  const contact = { ...DEFAULT_CONTACT, ...(content.contact || {}) };
  const canonical = `${SITE_URL}${locale === "en" ? `/en/${section.slug}` : `/${section.slug}`}`;
  const updated = section.updatedAt
    ? new Date(section.updatedAt).toISOString().slice(0, 10)
    : null;
  const venueNames = venues.map((v) => v.name).filter(Boolean).join(" / ");

  const listEntries = highlights.flatMap(({ kind, items }) =>
    items
      .map((item) => ({
        name: item.title,
        path: sectionItemPath(locale, section.slug, item.slug, kind),
      }))
      .filter((entry): entry is { name: string; path: string } => !!entry.path)
  );
  const listItems = listEntries.map((entry, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: entry.name,
    url: `${SITE_URL}${entry.path}`,
  }));
  const faqJsonLd = buildFaqJsonLd(faqs);
  const serviceJsonLd = contact.phone
    ? {
        "@context": "https://schema.org",
        "@type": "Service",
        name: `${section.name}教学服务`,
        serviceType: "滑雪教学",
        areaServed: { "@type": "Place", name: "吉林市" },
        provider: {
          "@type": "Organization",
          name: hero.eyebrow || section.name,
          telephone: contact.phone,
          url: canonical,
        },
        url: canonical,
      }
    : null;
  const kindItems = (kind: SectionKind) => highlights.find((h) => h.kind === kind)?.items ?? [];

  return (
    <main className="section-page" data-ski-theme={theme}>
      <SkiThemePreview />

      <section className="ski-hero" id="hero">
        <p className="ski-eyebrow">{hero.eyebrow}</p>
        <h1>{hero.title}</h1>
        <p>{hero.subtitle}</p>
        <div className="ski-actions">
          <Link className="ski-btn" href={hero.primaryCta?.href || "#lead"}>
            {hero.primaryCta?.label || "预约咨询"}
          </Link>
          <Link className="ski-btn ski-btn-line" href={hero.secondaryCta?.href || "#types"}>
            {hero.secondaryCta?.label || "查看选板型"}
          </Link>
        </div>
      </section>

      <section className="ski-block" id="types">
        <h2>双板还是单板</h2>
        <ul className="ski-grid">
          {boardTypes.map((t, i) => (
            <li key={i} className="ski-card">
              <h3>{t.name}</h3>
              <p className="ski-tag">{t.tag}</p>
              <p>{t.desc}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="ski-block" id="courses">
        <ModuleHead title="课程" href={sectionPath(locale, section.slug, "courses")} />
        <ItemList items={kindItems("courses")} kind="courses" locale={locale} sectionSlug={section.slug} />
      </section>

      <section className="ski-block" id="cases">
        <ModuleHead title="教学案例展示" href={sectionPath(locale, section.slug, "cases")} />
        <ItemList items={kindItems("cases")} kind="cases" locale={locale} sectionSlug={section.slug} />
      </section>

      <section className="ski-block" id="venues">
        <h2>三家雪场介绍</h2>
        <ul className="ski-grid">
          {venues.map((v, i) => (
            <li key={i} className="ski-card">
              <span className="ski-code">{v.code}</span>
              <h3>{v.name}</h3>
              <p>{v.desc}</p>
              {v.tag ? <p className="ski-tag">{v.tag}</p> : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="ski-block" id="guides">
        <ModuleHead title="来之前先看懂" href={sectionPath(locale, section.slug, "guides")} />
        <ItemList items={kindItems("guides")} kind="guides" locale={locale} sectionSlug={section.slug} />
      </section>

      <section className="ski-block" id="articles">
        <ModuleHead title="本地资讯" href={sectionPath(locale, section.slug, "blog")} />
        <ItemList items={kindItems("blog")} kind="blog" locale={locale} sectionSlug={section.slug} />
      </section>

      <section className="ski-block" id="faq">
        <h2>常见问题</h2>
        {faqs.length === 0 ? (
          <p className="ski-empty">暂无内容</p>
        ) : (
          <div className="ski-faq">
            {faqs.map((f) => (
              <details key={f.question}>
                <summary>{f.question}</summary>
                <p>{f.answer}</p>
              </details>
            ))}
          </div>
        )}
      </section>

      <section className="ski-block ski-contact" id="lead">
        <h2>先聊聊，再决定上不上雪</h2>
        {contact.note ? <p>{contact.note}</p> : null}
        {contact.phone ? (
          <p>
            电话 <a href={`tel:${contact.phone}`}>{contact.phone}</a>
          </p>
        ) : null}
        {contact.wechat ? <p>微信 {contact.wechat}</p> : null}
        {contact.address ? <p>地址 {contact.address}</p> : null}
        {contact.wechatQr ? (
          <figure className="ski-qr">
            <img
              src={contact.wechatQr}
              alt="微信扫码预约滑雪课程"
              width={220}
              height={313}
              loading="lazy"
            />
            <figcaption>微信扫码，添加好友预约</figcaption>
          </figure>
        ) : null}
        {venueNames ? <p className="ski-meta">服务雪场：{venueNames}</p> : null}
        {updated ? <p className="ski-meta">最后更新：{updated}</p> : null}
      </section>

      {listItems.length > 0 ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: section.name,
            url: canonical,
            numberOfItems: listItems.length,
            itemListElement: listItems,
          }}
        />
      ) : null}
      {faqJsonLd ? <JsonLd data={faqJsonLd} /> : null}
      {serviceJsonLd ? <JsonLd data={serviceJsonLd} /> : null}
    </main>
  );
}

/** 板块列表页：guides / blog / courses / cases */
export function SectionListView({
  section,
  locale,
  kind,
  items,
}: SectionCommonProps & { kind: SectionKind; items: SectionItem[] }) {
  const theme = resolveSectionTheme(section);
  return (
    <main className="section-page" data-ski-theme={theme}>
      <SkiThemePreview />
      <section className="ski-block ski-list-head">
        <Link className="ski-back" href={sectionPath(locale, section.slug)}>
          ← {section.name}
        </Link>
        <h1>
          {section.name} · {SECTION_KIND_META[kind][locale === "en" ? "en" : "zh"]}
        </h1>
        <p className="ski-list-count">共 {items.length} 条内容</p>
        <nav className="ski-tabs" aria-label="板块内容分类">
          {SECTION_KINDS.map((k) => (
            <Link
              key={k}
              className={k === kind ? "ski-tab is-active" : "ski-tab"}
              href={sectionPath(locale, section.slug, k)}
              aria-current={k === kind ? "page" : undefined}
            >
              {SECTION_KIND_META[k][locale === "en" ? "en" : "zh"]}
            </Link>
          ))}
        </nav>
        <ItemList items={items} kind={kind} locale={locale} sectionSlug={section.slug} />
      </section>
    </main>
  );
}
