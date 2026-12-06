/** 板块页结构化数据生成（与 lib/geo-seo.ts 同层） */

function stripHtml(input: string): string {
  return String(input || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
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
