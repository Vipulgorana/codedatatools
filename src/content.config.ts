/**
 * Content collections (ADR-022, AEO.md §5). Content holds human-written documentation only:
 * titles, descriptions, SEO fields and references live in the registry and are NOT repeated here.
 * Only `definition` and one example are required; other sections appear when they apply to the
 * tool (no fixed section list, no word counts). Markdown body = use cases, behaviour,
 * limitations, troubleshooting, in whatever headings fit the tool.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { GUIDE_TOPICS, type GuideTopic } from './content/guide-topics';
import { icons, type IconName } from './icons/material-symbols';

/** YAML parses unquoted 2026-12-15 as a Date; accept both and normalise to "YYYY-MM-DD". */
const isoDate = z.preprocess(
  (v) => (v instanceof Date && !Number.isNaN(v.getTime()) ? v.toISOString().slice(0, 10) : v),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD'),
);

/** Functional-readiness gate: only `approved` content (named human reviewer + date) can publish. */
const review = z
  .object({
    status: z.enum(['draft', 'approved']),
    reviewer: z.string().min(1).optional(),
    date: isoDate.optional(),
  })
  .strict()
  .refine((r) => r.status !== 'approved' || (r.reviewer && r.date), {
    message: 'approved content needs reviewer and date',
  });

const tools = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/tools' }),
  schema: z
    .object({
      /** Direct, tool-specific definition ("What does X do?"). A blank line starts a new paragraph. */
      definition: z.string().min(40),
      /** Section headings phrased for this tool; the default is "How to use <name>" and so on. */
      headings: z
        .object({
          definition: z.string().min(1).optional(),
          steps: z.string().min(1).optional(),
          examples: z.string().min(1).optional(),
          options: z.string().min(1).optional(),
        })
        .strict()
        .default({}),
      /** Concise numbered steps matching real UI controls (rendered before examples). */
      steps: z.array(z.string().min(1)).default([]),
      /** Example INPUTS only; outputs and byte counts are computed by the real engine (AGENTS R6). */
      examples: z
        .array(
          z
            .object({
              title: z.string().min(1),
              input: z.string(),
              /** The settings in words, for tools whose example input is `key=value` pairs. */
              shown: z.string().min(1).optional(),
              /** Settings that differ from the defaults; the note names them. */
              settings: z.record(z.string(), z.union([z.string(), z.boolean()])).optional(),
              note: z.string().optional(),
            })
            .strict(),
        )
        .min(1),
      /** Byte counts next to examples; turn off where size is not what the tool is about. */
      showExampleSizes: z.boolean().default(true),
      /** User-facing explanation of options the tool actually has. */
      options: z
        .array(z.object({ name: z.string(), description: z.string() }).strict())
        .default([]),
      /** Full error/warning code reference rendered in an expandable <details> in initial HTML. */
      errorReference: z
        .array(z.object({ code: z.string().min(1), description: z.string().min(1) }).strict())
        .default([]),
      faq: z
        .array(z.object({ question: z.string().min(1), answer: z.string().min(1) }).strict())
        .default([]),
      relatedGuideIds: z.array(z.string()).default([]),
      review,
    })
    .strict(),
});

const guides = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/guides' }),
  schema: z
    .object({
      title: z.string().min(10).max(70),
      description: z.string().min(50).max(170),
      /** Heading under which the guides index lists this guide. */
      topic: z.enum(Object.keys(GUIDE_TOPICS) as [GuideTopic, ...GuideTopic[]]),
      datePublished: isoDate,
      dateModified: isoDate,
      status: z.enum(['draft', 'published']),
      relatedToolIds: z.array(z.string()).default([]),
      review,
    })
    .strict(),
});

/** Legal and site pages: /privacy, /terms, /about, /contact. */
const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: z
    .object({
      title: z.string().min(5).max(70),
      description: z.string().min(50).max(170),
      /** Opening paragraph, shown larger than the body. */
      lead: z.string().min(40).max(400),
      /** Short cards under the lead (About, Contact). With `href` the whole card is a link. */
      highlights: z
        .object({
          heading: z.string().min(3),
          items: z
            .array(
              z
                .object({
                  icon: z.enum(Object.keys(icons) as [IconName, ...IconName[]]),
                  title: z.string().min(3).max(60),
                  text: z.string().min(10).max(220),
                  href: z
                    .string()
                    .regex(/^(\/|mailto:)/)
                    .optional(),
                })
                .strict(),
            )
            .min(2)
            .max(4),
        })
        .strict()
        .optional(),
      dateModified: isoDate,
      review,
    })
    .strict(),
});

/** Optional advice under the tool list of a category page (file name = category id). */
const categories = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/categories' }),
  schema: z.object({ heading: z.string().min(10).max(60) }).strict(),
});

export const collections = { tools, guides, pages, categories };
