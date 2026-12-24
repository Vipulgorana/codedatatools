/**
 * Indexability = production build AND template ready AND content ready (SEO.md §2).
 *
 * TEMPLATE_READY flips to true in the prompt that ships the final, approved design for that page
 * type. Until then every page of that type is noindex and absent from the sitemap, even if a tool
 * is published (e.g. the Prompt 05 minimal templates).
 */
export const TEMPLATE_READY = {
  home: true, // Prompt 08 (also needs ≥1 published tool — site-pages.ts)
  directory: true, // Prompt 08 (also needs ≥1 published tool)
  category: true, // Prompt 08 (categories exist only with published members)
  tool: true, // Prompt 12 (workspace + docs layout)
  guide: true, // Prompt 12 (approved guides)
  info: true, // Prompt 23 (legal, about and contact pages)
} as const;

export interface ReviewState {
  status: 'draft' | 'approved';
  reviewer?: string | undefined;
  date?: string | undefined;
}

/** Content markers that must never reach a published page. */
const PLACEHOLDER = /\b(TODO|TBD|lorem ipsum|placeholder|stub)\b/i;
const UNFINISHED = /\b(TODO|TBD|stub)\b/i;

export function contentProblems(
  review: ReviewState | undefined,
  texts: readonly string[],
  /** True only for a page whose subject is Lorem Ipsum; it may name it. */
  isAboutPlaceholders = false,
): string[] {
  const problems: string[] = [];
  if (!review) return ['no content entry'];
  if (review.status !== 'approved') problems.push('content review not approved');
  else if (!review.reviewer || !review.date) problems.push('approved content lacks reviewer/date');
  const marker = isAboutPlaceholders ? UNFINISHED : PLACEHOLDER;
  for (const t of texts)
    if (marker.test(t)) problems.push(`placeholder text: "${t.match(marker)?.[0]}"`);
  return problems;
}
