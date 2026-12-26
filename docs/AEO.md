# AEO — Technical Content and Answer Discoverability

Authoritative for: per-tool and guide content structure, accuracy rules and review process. Technical SEO mechanics: SEO.md. How page text is researched, written and tested: content-editorial-guidelines.md.

## 1. Position
"Answer Engine Optimization" has no published ranking specification. This document separates:
- **Established practice** (documented by search engines): helpful, accurate, people-first content; clear headings; content in crawlable HTML; structured data matching visible content; fast, accessible pages.
- **Speculative practice** (plausible, unproven): concise definitional first sentences, explicit Q&A phrasing, citing primary specifications, stable factual statements that are easy to quote. We adopt these only because they also improve human readability — not because they are known ranking factors.

No promises of AI-answer citations or traffic.

Emerging conventions such as `llms.txt` have no documented effect on Google ranking; they are **not** required. One may be added later as a low-cost experiment, generated from the registry, without being treated as an SEO requirement. Visible FAQs exist for users; FAQ structured data is not used (SEO.md §4) and no FAQ format guarantees rich results or AI citations.

## 2. Tool page content structure
Order matches the approved design (DESIGN.md §5.10). Headings may be phrased naturally per tool; the sections are required unless marked optional.

| Section | Requirement |
|---|---|
| Direct definition (first paragraph under "What does X do?") | 1–3 sentences: what it does, to what input, with what result. Specific to this tool's behaviour (e.g. removes whitespace outside string literals; states implementation benefits without exaggerated guarantees). |
| How to use | Numbered `steps` in frontmatter matching real UI labels; mention keyboard shortcut. Rendered before examples. |
| Verified example | Input from content file; **output and byte counts computed by the engine at build/test time**. An input that is a list of settings is shown in words through `shown`. Side by side on desktop, stacked on phones (`whitespace-pre-wrap [overflow-wrap:anywhere]` and `tabindex="0"` scrollable `<pre>`) so long single-line outputs stay readable without clipping or page overflow. |
| Common use cases | Concrete developer scenarios; no marketing. |
| Technical behaviour & limitations | What is preserved/changed, standards followed, token preservation vs. identical source text (whitespace removal, BOM stripping, line-ending normalisation), distinct input-size vs. output-size limits (benchmarked values), what is not supported. |
| Troubleshooting | Left out on a few small tools, listed by name in the audit (ADR-075). Prominent common errors (each distinct issue separated cleanly) in Markdown body + `errorReference`, shown as "All messages and what they mean" with a readable name for each code (all codes present in initial HTML, matched to engine error codes by test). Never suggest fixes that silently alter data (e.g. stripping hex prefixes or dropping bare decimals). |
| FAQ | 3–6 (YAML Formatter: up to 10, founder 2026-12-23) concise questions covering data preservation, tool comparison, invalid input handling and size limits. Question and answer both in view (ADR-077); no FAQPage markup (SEO.md §4). |
| Related guides | From `relatedGuideIds`, most relevant first, shown beside the text, below it on narrow screens. Links go both ways: a guide lists every tool that links to it in `relatedToolIds` (tested). |
| Related tools | From the registry; rendered automatically only when destinations are published. |
| References | Primary sources only (RFCs, ECMA, W3C/WHATWG, MDN for platform APIs) at the bottom. URLs checked for reachability in a scheduled (non-blocking) job: `.github/workflows/references.yml`, or `pnpm check:references` locally. |
| Privacy note (optional) | Only for `privacy: 'local'` tools, wording per SECURITY.md §6. |

## 3. Accuracy rules
1. Every behavioural claim maps to a test or a cited specification. Reviewer checks the mapping (PR checklist).
2. When behaviour changes, docs change in the same PR (AGENTS R13).
3. No invented statistics, benchmarks, comparisons with competitors, usage counts, or "trusted by" statements.
4. Limits are stated as measured values with context ("tested up to N MB in Chrome on <profile>") or omitted.
5. No content produced by swapping the tool name in a shared template. Shared *structure* is fine; shared *sentences* across tools are flagged by a CI similarity check (warn when two tools' docs share long identical passages, excluding boilerplate like the privacy note). Implemented in `tests/unit/documentation-audit.test.ts`: 25 identical consecutive words outside the limits section fail the test.
6. No arbitrary word counts. Length follows the tool's genuine complexity; simple tools can have short docs.
7. AI-assisted drafting is allowed, but a human with domain knowledge must verify every technical statement before `status: 'published'`; the PR records who reviewed.

## 4. Guides
- Purpose: explain concepts behind tools (e.g. JSON minification, fixing invalid JSON, JSON vs XML).
- Each guide: `TechArticle`, real `dateModified`, links to relevant tools and primary references.
- Each guide names a `topic` from `src/content/guide-topics.ts`. `/guides` groups the guides under these headings; add a topic only when several guides need it. After the text come its related tools, each with its short description from the registry, and then up to three other guides, chosen by shared tools and topic. From 1024 px the tools stand beside the text.
- A guide whose reader has something to paste, open or try links the fitting tool in one plain sentence before the first heading or right after the first example, not in a box or button (founder, 2026-12-26). A guide that only explains doesn't need one. The sentence must be true of the tool.
- A guide is published only when it adds explanation beyond the tool page (no duplication).
- Launch requirement: the guides linked from published tools (`json-minification`, `fix-invalid-json`) exist. `json-vs-xml` shown in mockups is optional; do not link it until published.

## 5. Content model (ADR-022) — implemented in `src/content.config.ts` (Prompt 06)

Required: `definition`, ≥1 example **input**, `review`. Optional, rendered only when present: `steps`, `options`, `errorReference` (expandable full error/warning code reference in initial HTML), `faq`, `relatedGuideIds`, `headings` (replaces the default heading of the definition, steps, examples or options section), `showExampleSizes` (default `true`; `false` hides the byte counts next to examples), Markdown body (use cases, behaviour, limitations, prominent troubleshooting — headings chosen per tool). Titles, descriptions and references are NOT in content (they come from the registry). Publication requires `review.status: approved` with a named reviewer and date, and no placeholder markers (TODO/TBD/lorem ipsum/placeholder/stub) — checked at build time. The example below shows the original proposal; the schema file is authoritative.

```yaml
# src/content/tools/json-minifier.md (frontmatter — illustrative)
toolId: json-minifier
definition: >-
  JSON Minifier removes insignificant whitespace between JSON tokens …
examples:
  - title: Formatted object
    input: |
      { "user": "ada_lovelace", … }
    # output, inputBytes, outputBytes are generated — not stored here
faq:
  - q: Does minification change whitespace inside JSON strings?
    a: No. …
references:
  - { title: "RFC 8259 — The JSON Data Interchange Format", url: "https://datatracker.ietf.org/doc/html/rfc8259" }
reviewedBy: <name>   # required for published
reviewedOn: 2026-12-15
```
Quote any value that contains ` #`: in unquoted YAML it starts a comment and the rest of the sentence is lost (enforced by `tests/seo/seo-content.test.ts`).

Markdown body holds use cases, behaviour, troubleshooting prose.

## 6. Review checklist (per tool PR)
- [ ] Definition is specific and correct.
- [ ] Steps match actual UI labels.
- [ ] Examples computed, not typed.
- [ ] Limits are measured or absent.
- [ ] Error list matches engine codes.
- [ ] References are primary and reachable.
- [ ] No duplicated prose from other tools.
- [ ] No promotional claims; privacy wording approved.
