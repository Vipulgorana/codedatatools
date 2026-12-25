# Product Requirements — CodeDataTools

Authoritative for: product scope, users, goals, release scope and acceptance targets. Technical "how" lives in ARCHITECTURE.md; tool specs in TOOLS.md.

## 1. Product

| | |
|---|---|
| Brand | CodeDataTools |
| Domain | https://codedatatools.com |
| Tagline | None on the site (removed 2026-12-24, ADR-075) |
| Positioning | Free online tools for code, text and data |
| Initial market | English-speaking developers worldwide |
| Revenue | Google AdSense (not assumed approved; not a launch prerequisite — ADR-012); premium features possible later |

## 2. Problem and differentiation

Incumbents (codebeautify.org, freeformatter.com, jsonformatter.org, onlinetools.com, browserling.com/tools) have broad catalogues. We will not out-scale them at launch. We compete on things that can be verified:

1. **Correctness** — e.g. lossless JSON minification that preserves big integers and escapes (TOOLS.md §5). Every claim in documentation is backed by a test.
2. **Speed** — static pages, per-page JS budgets, no render-blocking third parties at launch.
3. **Clarity** — precise error locations and actionable fixes.
4. **Privacy** — tools process locally; no user content in URLs, analytics or storage. Claims are worded to match what the architecture enforces (SECURITY.md §6).
5. **Accessibility** — WCAG 2.2 AA as a release gate.
6. **Documentation quality** — human-written, tool-specific technical content (AEO.md).

A first keyword and competitor pass was done on 2026-12-22 (SEO_RESEARCH.md, Prompt 26); a full feature parity analysis was not. No search-volume or revenue figures are assumed anywhere.

## 3. Users and primary jobs

| User | Job to be done |
|---|---|
| Backend/frontend developer | Quickly format, minify, validate or convert a payload pasted from logs/APIs |
| Data engineer | Convert between JSON/CSV/YAML/XML; validate shape |
| IT/DevOps | Decode JWT/Base64, parse cron, convert timestamps |
| Learner | Understand why input is invalid and how to fix it |

Non-users for v1: teams needing accounts, saved history, APIs, or collaboration.

## 4. Functional scope — initial release

### 4.1 Platform features
| ID | Feature | Source |
|---|---|---|
| F1 | Homepage: search-first hero, every tool by category, four guides (ADR-076, ADR-077) | Stitch screens 1–3 |
| F2 | All Tools directory with category filter tabs, grid/list toggle, client-side filter | Screen 4, ADR-018 |
| F3 | Category pages grouped by task | Screen 6 |
| F4 | Global command palette (⌘K / Ctrl+K, header search) with alias matching | Screen 5, ADR-006 |
| F5 | Favorites (star) and Recently used — local only, tool IDs only | Screens 1–2, 7 |
| F6 | Light theme by default, dark by choice | Screens 3, 9, ADR-064 |
| F7 | Tool page: workspace + technical documentation + related tools | Screens 7–12 |
| F8 | Guides (`/guides/<slug>`) — at least the 2 referenced by JSON Minifier at launch | Stitch spec |
| F9 | Legal/editorial: about, contact, privacy, terms, cookies (if any cookies/ads), changelog | Stitch footer |
| F10 | Custom 404 with search and category links | SEO.md |
| F11 | Ad slot component (disabled at launch) | ADR-012 |

Out of scope v1: accounts, server processing, URL-fetch input, shareable result links, workflow builder, editing the text of a PDF and text recognition (ADR-079), photo editing beyond the image tools of ADR-062, i18n (structure-ready only).

Added after launch: tools that were used also work without a connection, and the site can be installed (ADR-104).

"Request a tool" and "Report a bug": covered by `/contact` with `mailto:` links (no backend, RISKS.md Q6).

### 4.2 Tool catalogue
All registered tools are published except HTML Minifier (deferred, ADR-042): TOOLS.md §3. The first plan had 40; the founder approved the others under Prompt 26.

## 5. Release plan (follows the founder's prompt sequence; detail in TASKS.md)

| Release | Prompt | Content | Gate |
|---|---|---|---|
| R0 Preview | 07–12 | Foundation + JSON Minifier on a preview URL, `noindex` | All quality gates on included pages |
| R1 Production launch | 23 | Every tool that has passed its publication checklist by then (target: the 40-tool catalogue, minus any deferrals the founder approves) + guides + legal pages | Gates + per-tool checklist + Prompts 19–22 audits |
| R2 Indexing & analytics | 24 | Search Console, Bing; analytics per ADR-011 | — |
| R3 Monetisation | 25 | Ads if approved and ADR-012 resolved | Separate perf/privacy evaluation |

Unfinished tools stay `draft` and are invisible; launch is not delayed to force all 40 through. **Open recommendation (RISKS.md D14):** consider an earlier production launch with ~13 finished tools (TASKS.md estimate option) to start accumulating search data sooner; this reorders Prompt 23 and needs founder approval.

## 6. Acceptance targets (release gates)

Measurable targets, not guarantees. Methods and configs: TESTING.md.

| Area | Target |
|---|---|
| Types | 0 TypeScript errors (`astro check`, `tsc --noEmit`) |
| Links | 0 broken internal links in built output |
| Security | 0 known critical/high vulnerabilities in shipped dependencies at release (`pnpm audit --prod`), CSP enforced |
| Accessibility | WCAG 2.2 AA: 0 axe violations (serious/critical) + manual keyboard/screen reader checklist passed |
| Performance (no ads) | Lighthouse Performance ≥ 95 under TESTING.md §6 config |
| SEO | Lighthouse SEO = 100 on indexable pages; SEO checker 0 errors |
| Field CWV (p75, once data exists) | LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 (ADR-014) |
| Correctness | Each engine meets its test matrix in TOOLS.md; JSON Minifier property tests pass |

## 7. Content principles

- No promotional repetition ("Free", "Fast", "No registration") — per Stitch spec voice rules. Note: the approved homepage H1 "Free Online Developer Tools" is retained as the single sanctioned use (RISKS.md D3).
- No fake statistics, reviews, ratings, usage counts or benchmarks.
- Privacy statement only on tools that genuinely process locally, worded per SECURITY.md §6.

## 8. Success metrics (post-launch, observed — not forecast)

Indexed published pages vs. submitted (Search Console), organic clicks/impressions trend, CWV pass rate, tool error-rate reports via issue tracker. Revenue metrics only after ads exist. No targets are set until baseline data exists.
