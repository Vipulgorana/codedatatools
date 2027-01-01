# Implementation Tasks

Authoritative for: task order, dependencies, prompt mapping, estimates and status. Tasks are grouped by the founder's prompt sequence (00–26). `docs/check_list.txt` is a historical copy of that list and no longer maintained (founder, 2026-12-22). Status: `[ ]` todo · `[~]` in progress · `[x]` done (only with the Definition of Done met — AGENTS.md §3).

Tests, accessibility, security and documentation are part of every task (AGENTS R17). The audit prompts (12, 19–22) verify, they do not substitute.

Legacy phase names used in other docs: **Phase 0** = Prompts 00–02, **Phase 1** = Prompts 03–09 (foundation), **Phase 2** = Prompts 10–12 (workspace + JSON Minifier), later phases = Prompts 13+. Release labels R0–R3 are defined in PRD.md §5.

Effort unit: developer-days (d) of ~6 productive hours, one experienced developer with AI assistance. See §Estimates.

## Current state (2026-12-24)
- **Done:** Prompts 00–19. The registry has 64 tools, 63 published; `html-minifier` is deferred (ADR-042). Nineteen guides and four site pages are published. The site-wide content pass is merged (PR 38, `docs/content-audit-progress.md`).
- **Audits 20–22:** done, except the checks listed in their rows below.
- **Prompt 23:** `codedatatools.com` is live since 2026-12-24, with the founder's approval. Open: the rest of the launch checklist (DEPLOYMENT.md §10).
- **Prompts 24–25:** wait for production. **Prompt 26:** ongoing; the ranked build list is at the end of `docs/SEO_RESEARCH.md`.

## Prompt 00–02 — Discovery, architecture, audit
- [x] T0.1 Stitch discovery (read-only), project `5490626456366120637`. *(Prompt 00)*
- [x] T0.2 Documentation set. *(Prompt 01)*
- [x] T0.5 Architecture audit and corrections — `docs/ARCHITECTURE_AUDIT.md`. *(Prompt 02)*
- [~] T0.3 Founder decisions — the open ones are in RISKS.md "Decision deadlines by prompt" (Prompts 23 and 25).
- [x] T0.4 Export Stitch screenshots (PNG, 12 screens). They are in `design/mockups/`.

## Prompt 03 — Repository initialization and dependencies
| ID | Task | Depends on | Effort |
|---|---|---|---|
| [x] T1.1 | Astro (static, `build.format: 'file'`, `trailingSlash: 'never'`, `inlineStylesheets: 'never'`), TS strictest, pnpm, ESLint/Prettier, Vitest, Wrangler config, `.gitignore`/`.editorconfig`/`.env.example`/`.node-version`, licence `UNLICENSED`. **No island framework (ADR-004).** Versions: ADR-029. | T0.3 | 1 d est. / ~0.5 h actual agent time |
| [x] T1.2 | `ci.yml`: frozen install, check, lint, test, build, prod audit (high+); actions pinned by SHA; no secrets | T1.1 | 0.5 d est. |

Prompt 03 deviations: Playwright deferred to Prompt 07 (first UI to test end-to-end); scripts for checks not yet implemented (`check:registry`, `check:seo`, `test:e2e`) are **omitted** rather than added as always-failing stubs, so CI stays green-meaningful — each is added to CI in its prompt. Verified: `pnpm install --frozen-lockfile`, `check`, `lint`, `test` (3 tests), `build`, `astro dev` (HTTP 200), `wrangler deploy --dry-run`, `wrangler dev` (`/`→200, `/index`→307, `/nope`→404, headers applied). CI workflow itself has not run (no remote).

## Prompt 04 — Design system and reusable components
| [x] T1.3 | Tailwind v4 tokens (`light-dark()`), self-hosted fonts, reduced motion, focus styles (ADR-030) | T1.1 | 1 d |
| [x] T1.4 | Icons vendored (ADR-005/030), BrandLogo + favicons + apple-touch icon generated from original with verification tests | T1.3, T0.4 | 1 d |
| [~] T1.4a | Founder confirmations: D1 approved (input borders/contrast/warning). Still open: small-count states, tablet defaults, D15 wordmark | T0.3 | founder |
| [x] T1.6 | Island framework spike React vs Preact — **not needed:** the founder chose React in Prompt 07 (ADR-004) | — | 1–2 d |
| [x] T1.7a | Primitives: Button, IconButton, TextLink, TextInput, Select, Checkbox, Badge, Card, Separator, Container, SectionHeading, StatusMessage, Icon, BrandLogo. Breadcrumb, ToolCard, CategoryTile, skip link → Prompt 07/08 with layouts (need routing data) | T1.3, T1.4 | 1.5 d |

Prompt 04 results: 96 unit tests (token contrast, brand-asset geometry, component a11y contracts, config); `check`, `lint`, `test`, `build`, `check:build` pass; zero client JavaScript in build; dev showcase at `/dev/showcase` (dev server only) visually checked via headless Edge screenshot in both themes. Pixel comparison against `design/mockups/` is pending real pages (Prompts 07–08). Actual agent time ≈ 1.25 h.

## Prompt 05 — Tool Registry and routing
| [x] T1.5 | Registry types, 10 categories, 40 draft tools (one file each), queries, validation, `[slug].astro` + minimal `/tools`, lazy engine contract, `check:registry` in CI, build-time validation, draft-leak check in `check:build` (ADR-031) | T1.1 | 2–3 d est. / ≈1 h agent time |

Prompt 05 results: 126 unit tests (5 in `check:registry`); `check`, `lint`, `test`, `check:registry`, `build`, `check:build` pass; production build emits `index.html` and `tools.html` only (no tool/category pages: nothing published). Verified by temporary experiments (reverted): publishing without engine/docs fails `astro build` with 6 errors; with stub engine + content the build emits `/json-minifier` and `/json-tools` with correct canonical and breadcrumb; a planted draft link fails `check:build`.

**Adding a tool (workflow, verified):** 1) `src/registry/tools/<id>.ts` (`status: 'draft'`); 2) `src/engines/<module>/index.ts` (+ `worker.ts`) with tests; 3) `src/content/tools/<id>.md`; 4) set `engine`, `seo`, `references`, `lastMeaningfulModified`, `status: 'published'`, and add it to a task group if its category has them. No page, navigation or count edits.

## Prompt 06 — SEO and AEO infrastructure
Completed (≈1.5 h agent time): SEO engine, SeoHead/JsonLd, content collections, readiness gates, sitemap/robots/redirects, 404, guide route, `check:seo` in CI (preview + production). 151 unit tests. Fixture experiment (reverted) verified indexable output, 301/307/404 behaviour and build failures for unapproved/placeholder content. Production registry unchanged: 40 drafts, 0 published. ADR-032.
| [x] T1.8 | `src/seo/` meta + JSON-LD (ADR-025), sitemap, robots, 404, content collection schemas (ADR-022), `check:seo` incl. initial-HTML content checks and link checker | T1.5 | 2–3 d |

## Prompt 07 — Global layout and theme management
Completed (≈1.5 h agent time): BaseLayout, Header, Footer, MobileMenu (in Header), ThemeToggle, Breadcrumb, SkipLink; all pages on BaseLayout; React integration (dev probe only); Playwright + axe suite (42 tests × desktop/mobile) served by Wrangler with CSP/third-party/console guards (guard verified to fail on an injected inline script). T1.6 spike superseded by founder decision (ADR-004 closed). T1.9a preview **deployment** not done (no Cloudflare credentials/authorization); local Wrangler serving covers routing/headers verification.
| [x] T1.7b | BaseLayout, Header (desktop + mobile drawer), Footer (single responsive), focus-not-obscured scroll padding | T1.7a, T1.5 | 2 d |
| [x] T1.10 | Theme toggle island + no-flash script + CSP hash automation | T1.7b, ADR-004 decided | 1 d |
| [x] T1.9a (done 2026-12-22 in Prompt 23: preview deployed, tested on the real host, rolled back and restored) | **Preview deployment pipeline** (wrangler config, `_headers`, preview workflow, noindex, verify ADR-015/404 behaviour). Recommended here so later prompts test against real hosting; production stays in Prompt 23. | T1.8 | 1–1.5 d |

## Prompt 08 — Homepage, directory and categories
Completed (≈2 h agent time): ADR-019 finalised; discovery components and views; readiness gating; dev fixture catalogue + 26 fixture E2E tests; 50 production E2E tests; 170 unit tests. Bugs found and fixed by tests/visual review: missing space in "14 tools" badge, `max-w-2xl` colliding with the `2xl` spacing token (32 px), underlined CTA link, "All 1 tools" plural.
| [x] T1.13 | Home, `/tools` (full list, client filters, view toggle), category branch of `[slug]`, small-count states (**Note, Prompt 14.0 reconciliation:** `/about`, `/privacy`, `/terms`, `/contact` stubs listed in the original Prompt 08 table were NOT created in `src/pages/` — `src/layout/navigation.ts` explicitly deferred legal pages to Prompt 23 / Q5. Historical Prompt 08 results remain accurate for Home, `/tools`, `[slug]` categories, and small-count states. The four pages were added in Prompt 23, 2026-12-22.) | T1.7b, T1.8 | 3 d |

## Prompt 09 — Search, favorites, recent tools
Completed (≈2.5 h agent time): search lib + index, command palette, header/home/mobile triggers, favorites, recently used, directory controls, mobile featured limit; 191 unit, 58 production E2E, 54 fixture E2E tests; search benchmark. No dependency changes. Bugs found during the work: `max-w-md` spacing collision (caught by the guard test), palette arrow-key race in tests, SEO checker over-matching path-specific noindex.
| [x] T1.11 | Storage lib, Favorites & Recently used islands | T1.5, ADR-004 | 1 d |
| [x] T1.12 | Search index endpoint, ranker (ADR-006), Command palette (combobox a11y, focus management) | T1.5, T1.7b | 3 d |

## Prompt 10 — Reusable workspace and processing engine
Completed 2026-12-15: contracts/controller/runner/worker host, CodeMirror 6 editors (shadow root, CSP-safe), ToolLayout + AdSlot (inactive), dev fixture + production-CSP E2E, measurements, build guard. Limits remain PROVISIONAL. See ADR-036.

**Onboarding verification — conditional pass.** Local Chromium runs passed 58 production-page tests, 54 discovery fixture tests and 51 workspace behavior tests. Four workspace screenshot cases and five desktop measurements also passed. T2.1 can start with the ADR-009 tokenizer evaluation. The founder subsequently approved D4 in Prompt 11. See DESIGN.md §8c for visual differences and RISKS.md W1–W4 for the remaining release checks.
| [x] T2.2 | Workspace controller (state machine, staleness, revisions, debounce) + tests | ADR-004 | 2 d |
| [x] T2.3 | Runner + `exposeEngine` + per-engine worker entries (ADR-024), cancel/terminate, progress | T2.2 | 1–2 d |
| [x] T2.5 | Editor factory (CodeMirror 6): wrap, read-only, jump-to, expand, CSP-compatible styles, a11y labels, Tab-escape | T1.3 | 2–3 d |
| [x] T2.6 | `transform` renderer only (ARCHITECTURE.md §5.6): action bar, options, panels, status bar, diagnostics banner, mobile tabs, copy/download/upload, live region, resize separator with non-drag alternative | T2.2–T2.5, T1.4a | 4–5 d |

## Prompt 11 — JSON Minifier reference implementation
| [x] T2.1 | Tokenizer reuse evaluation (ADR-009 amendment) then engine + full test matrix (TOOLS.md §5.7) | T1.1 | 3–4 d |
| [x] T2.4 | Benchmarks → ADR-010/023 thresholds + registry limits | T2.1, T2.3 | 1–2 d |
| [x] T2.7 | Tool page layout: docs article, related tools, AdSlot (disabled), breadcrumbs | T1.8, T2.6 | 1 d |
| [x] T2.8 | Content: JSON Minifier docs + guides `json-minification`, `fix-invalid-json` (approved; published in Prompt 12) | T2.1 | 2–3 d |
| [x] T2.9 | E2E (TOOLS.md §5.5a contract), security, axe, visual comparison, 3-engine matrix (manual SR/iOS check remains open in RISKS.md) | T2.6–T2.8 | 2 d |

Prompt 11 results: ADR-009 evaluation kept the iterative single-pass scanner (`src/engines/json-minify/`); 328 engine tests pass (318 JSONTestSuite cases, nested property invariants, error-code/location coverage, doc-code parity). End-to-end 4× CPU-throttled Chromium benchmarks validated 256 KiB worker threshold, 1 MiB soft/preview/highlight-undo cap, 20 MiB hard limit, 30 s timeout (`docs/TESTING.md`). Five-project Playwright (`chromium`, `chromium-mobile`, `firefox`, `webkit`, `mobile`) + axe WCAG 2.2 AA + strict CSP pass on `/json-minifier` (`pnpm test:e2e:minifier`). `json-minifier` and both guides remain `draft` pending founder review.

## Prompt 12 — Reference implementation audit
| [x] T2.10 | Audit against TOOLS.md §5 and budgets; fix findings; publish on preview (noindex); record perf baseline | T2.9 | 1–2 d |

Prompt 12 results (2026-12-16): Audited `json-minify` scanner/tests, workspace lifecycle, strict CSP, privacy, visual mockups and scalability to 217+ tools. Resolved three material findings: (1) reduced 20 MiB 4×-CPU-throttled wall time from 1,280 ms → 732 ms (drift 631 → 421 ms) via `utf8ByteLength` ASCII fast path, native-first `decodeUtf8`, upload check skip and flat chunk joining; (2) eliminated Lighthouse CLS regressions on `/json-minifier` (0.6495 → 0, Perf 77 → 100) and `/guides/json-minification` (0.2197 → 0, Perf 89 → 100) using static workspace height reservation plus font preloads and metric-matched fallbacks; (3) fixed the intermittent mobile palette axe race by waiting for `.cdt-search-dialog` animations before analysis. Corrected `20 MiB` wording in `json-minifier.md` to "application-enforced input limit", flipped `TEMPLATE_READY.tool`/`guide` to `true`, and published only `json-minifier`, `json-minification` and `fix-invalid-json` (39 remaining tools kept as `draft`). Preview build passes with `noindex` protection (`docs/TESTING.md §13`, `docs/TOOLS.md §4` DoD). Ready to start Prompt 13.

## Prompts 13–18 — Tool waves
Each tool: TOOLS.md §4 process and §6 card; templates introduced only when first needed. Order follows the founder's prompts; within each prompt implement S tools first.
| Prompt | Tools | New templates | Effort (see §Estimates) |
|---|---|---|---|
| [x] 13 JSON | **Completed all 12 JSON tools (`13A–13E`, 2026-12-16):** `json-minifier` published; `11` remaining JSON tools (`Formatter`, `Validator`, `Escape`, `Unescape`, `to CSV`, `to YAML`, `to XML`, `Viewer`, `Diff`, `to TypeScript`, `Repair`) implemented & audited as `draft`; all `12` published 2026-12-16 (13I) | `compare`, `tree` | 30–52 d |

Prompt 13 results (`json-minifier` published; 11 JSON tools implemented/audited as `draft`, 2026-12-16):
- **Shared infra:** `WorkspaceHost.astro`, `workspaceLoaders` (`registry.ts`), `initShareButton` (`share.ts`), `scanJson` (minify/format/validate modes), `parseJsonAst` (`json-shared/ast.ts`), `textLocation` (`location.ts`), and `ToolWorkspace` extensions (`inlineOnDesktop`, `outputMode: 'report'`, `outputLanguage`, `infos` log). Zero runtime dependencies added (`ADR-039`).
- **13A–13D implementations:** `json-formatter` (2/4/tab inline toolbar, 10/20 MiB limits), `json-validator` (report panel, 100k depth), `json-escape`/`json-unescape` (RFC 8259 §7 single-pass, surrogate handling), `json-to-csv` (RFC 4180 dot flattening, `CSV_FORMULA_INJECTION` warning + prefix guard), `json-to-yaml` (YAML 1.2 block/literal, ambiguity quoting, zero `!!`), `json-to-xml` (`<root>`/`<item>`, entity escape, `@attr`/`#text`, `XML_KEY_SANITIZED`, XML 1.0 char guard), `json-viewer` (WAI-ARIA tree, 500-row bounded window, search, JSONPath copy), `json-diff` (dual editors, exact-text vs big-int-safe numeric normalization, occurrence-paired duplicates, non-color indicators), `json-to-typescript` (strict `tsc`-verified interfaces/types, collisions/reserved words/precision warning), and `json-repair` (conservative rules, ambiguous refusal, line-by-line change log + `scanJson` revalidation).
- **13E category audit:** Audited SEO metadata uniqueness, alias uniqueness, doc-example parity, isolated 12-tool published fixture routing/breadcrumbs/search, route bundle isolation (`0` React/CM on discovery; `1.25–5.74 KiB` gzip per JSON island), and live `astro dev` routes. Ready for Prompt 14 (pending founder publication review of JSON drafts).
| [x] 14 XML & SQL | **Completed 6 draft tools (`14A–14E`, merged `2f733c6`, hosted CI run `50238361138` pass):** XML Formatter/Minifier/Validator/to JSON, SQL Formatter/Minifier (published 2026-12-22) | — | 15–26 d |
| [x] 15 Encoding | **Completed 5 draft tools (`15A–15D`, merged `d63e0a2`, hosted CI run `50247281418` pass):** Base64 Encoder/Decoder, URL Encoder/Decoder, JWT Decoder (published 2026-12-22) | — | 5–9 d |
| [x] 16 HTML & CSS | **Completed 5 draft tools (`16A–16D`, 2026-12-18):** HTML Entity Encoder/Decoder, HTML Formatter, CSS Formatter, CSS Minifier (published 2026-12-22); HTML Minifier deferred per `ADR-042` / `RISKS.md D13` | — | 12–24 d |
| [x] 17 Generators & text | **Completed 6 draft tools (`17A–17D`, 2026-12-18):** UUID Generator, Password Generator, Random String Generator, Case Converter, Word Counter, Text Diff (published 2026-12-22) | `generate`, `stats`, shared `CompareEditors` | 9–15 d |
| [x] 18 YAML & advanced | **Completed 5 draft tools (`18A–18E`, `2026-12-18`):** YAML Formatter, YAML to JSON, Unix Timestamp Converter, Cron Expression Parser, Regex Tester (`39/40` implemented incl. deferred `html-minifier` per `ADR-042`; published 2026-12-22) | `regex`, `form-convert` | 14–24 d |
Deferrals (RISKS.md D13): HTML Minifier is deferred (ADR-042). JSON Repair and JSON to TypeScript were built.
**Recommendation (AUD-02):** Prompt 13 contains three of the four highest-risk tools (Diff, TypeScript, Repair). Consider splitting it (13a: simple JSON tools; 13b: Viewer/Diff/TypeScript/Repair after Prompts 15 and 17) so that simple, high-reuse tools ship first. Not applied; Prompt 13 was built in one go (13A–13E).

## Prompts 19–22 — Audits
| [x] 19 | Technical documentation & guides audit (AEO.md §6 checklist), run on all 39 implemented tools and both guides so drafts are ready for review. Automated checks and corrections done 2026-12-22 (`docs/TESTING.md §24`); the founder approved the 27 drafts for publication on 2026-12-22; troubleshooting sections for the last 9 JSON tools added 2026-12-22 at the founder's request (`docs/TESTING.md §31`) | 3–5 d |
| [~] 20 | Security & privacy audit (SECURITY.md, dependency review, CSP on preview), run on all 39 implemented tools. Audit, fixes and regression tests done 2026-12-22 (`docs/TESTING.md §25`); CSP and headers passed on the preview host the same day; open: the production host and HSTS (Prompt 23) | 2–4 d |
| [~] 21 | SEO & AEO audit (SEO.md §10 on preview, Rich Results spot checks), run on all 39 implemented tools, both guides and the discovery pages. Audit, fixes and regression tests done 2026-12-22 (`docs/TESTING.md §26`); open: Rich Results Test on the production URL (DEPLOYMENT.md §10; the preview is noindex); social sharing image added 2026-12-23 (DESIGN.md §3.8) | 2–3 d |
| [~] 22 | Accessibility (manual SR/keyboard pass across templates), performance (TESTING.md §6), full regression matrix, run on all 39 implemented tools, both guides and the discovery pages. Audit, fixes, regression tests and the Lighthouse CI gate done 2026-12-22 (`docs/TESTING.md §27`); open: a real contrast theme (`docs/TESTING.md §9`), needed before launch | 4–6 d |

## Prompt 23 — Cloudflare production deployment
| T1.9b | Production environment, custom domain, `www` redirect, headers, rollback test, launch checklist (DEPLOYMENT.md §10) | T1.9a, Prompts 19–22 | 1–2 d |
Legal pages final content (RISKS.md Q5) must be complete before the production deploy.

**First preview deployed 2026-12-22, production deployed 2026-12-24** from commit `4eb6f5b`, after the founder approved the launch and connected the domain. The rest of this note describes 2026-12-22. Prepared: manual `deploy.yml`, preview Worker config, `check:live`, rollback steps (DEPLOYMENT.md §5, §7), legal page drafts (`docs/legal/`), ADR-048. The founder approved the preview deploy and confirmed that `security@` and `support@` receive mail. **Open, all with the founder:** domain and DNS (he will set this up later), Windows contrast check, whether to get a legal review, production approval.

**Published 2026-12-22 (founder approval):** the 27 reviewed drafts and `/privacy`, `/terms`, `/about`, `/contact`. The registry then had `39` published tools in `10` categories (`63` since 2026-12-24, see Prompt 26); `html-minifier` stays a draft (ADR-042). Nothing is public until the production deploy.

## Prompt 24 — Analytics and search indexing
Search Console (DNS verification, sitemap), Bing; analytics per ADR-066. 0.5–1 d.

**Google Analytics (founder, 2026-12-24):** consent banner, loading rules and Privacy text are built (ADR-066, TESTING.md §52). The founder approved the banner and the wording on 2026-12-24. **Open, with the founder:** the settings listed in ADR-066 and the production release.

## Prompt 25 — AdSense and consent
Gated on AdSense approval and consent requirements (RISKS.md Q3). AdSlot live states, CSP changes, consent, with/without-ads evaluation. 3–6 d excluding approval wait.

**Groundwork done 2026-12-22:** requirements in ADS_RESEARCH.md, ADR-012 accepted by the founder (tool pages and guide articles). **Open, with the founder:** ads on sensitive tools, the CSP method and the ad label. **Also needed first:** the production site.

## Prompt 26 — Keyword research and catalogue expansion
Ongoing.

**First pass done 2026-12-22** (`docs/SEO_RESEARCH.md`, "Prompt 26 first pass"): titles aligned with searched wording, content gaps and a ranked shortlist of new tools. Keyword volumes and KD for the shortlist are still missing.

**Second pass done 2026-12-22** (same file, "Prompt 26 second pass"): a revised order for the remaining five candidates. The founder approved building the first four on 2026-12-22.

**New tools (founder approved 2026-12-22: CSV to JSON, Hash Generator, HTML Viewer):**
- CSV to JSON and Hash Generator: published in the registry after founder approval on 2026-12-22 (ADR-049, TESTING.md §28).
- HTML Viewer: safety design approved 2026-12-22 (ADR-050) and published in the registry after founder approval the same day.

**Second batch (founder approved building as drafts, 2026-12-22):** Image to Base64, Base64 to Image, Binary Translator and Hex to Text are built and published in the registry after founder approval on 2026-12-23 (ADR-051, TESTING.md §30). They go live with the production deploy.

**Number Base Converter (founder, 2026-12-23: "continue with all the tools"):** built (TESTING.md, "Number Base Converter") and published in the registry on 2026-12-23, after the founder wrote "publish everything you build". It goes live with the production deploy.

**XML Viewer (founder approved building, 2026-12-23):** built (ADR-054, TESTING.md §38) and published in the registry on 2026-12-23, after the founder wrote "publish everything you build". It goes live with the production deploy.

**Third batch (founder approved building, 2026-12-23):** Markdown Viewer is built (ADR-055, TESTING.md §37) and published in the registry on 2026-12-23, after the founder wrote "publish everything you build". It goes live with the production deploy.

**JSON Schema Validator (founder approved building the shortlist, 2026-12-23):** built (ADR-056, TESTING.md §40) and published in the registry on 2026-12-23, after the founder wrote "publish everything you build". It goes live with the production deploy.

**SVG Viewer (founder, 2026-12-23: all recommended tools, overnight):** first of the ranked list in `docs/SEO_RESEARCH.md`. Built (ADR-057, TESTING.md §43) and published in the registry. It goes live with the production deploy.

**SVG to PNG (same decision):** third of the ranked list. Built (ADR-058, TESTING.md §45) and published in the registry.

**Color Converter (same decision):** fourth of the ranked list. Built (ADR-059, TESTING.md §46) and published in the registry.

**JSON Schema Generator (same decision):** fifth of the ranked list. Built (ADR-060, TESTING.md §47) and published in the registry.

**Remove Duplicate Lines (same decision):** last of the ranked list. Built (TESTING.md §48) and published in the registry.

**Seven more tools (founder, 2026-12-24, after new keyword figures):** Subnet Calculator, Lorem Ipsum Generator, Image Converter, Image Compressor, Image Resizer, Image Color Picker and Images to PDF. The decision allows image tools in the product scope. Subnet Calculator and Lorem Ipsum Generator (TESTING.md §49), the four image tools (ADR-062, TESTING.md §50) and Images to PDF (ADR-063, TESTING.md §51) are built and published in the registry; no page-by-page review is recorded.

**YAML Validator (same ask):** second of the list. Built (TESTING.md §44) and published in the registry. The "yaml validator" alias moved here from YAML Formatter.

**Guides (same message):** `read-cron-expressions` and `base64-is-not-encryption` are published in the registry. The message approved publishing; no page-by-page review is recorded.

**JSON guides (founder, 2026-12-23: "Okay continue"):** `fix-invalid-json` is rewritten around real error messages, and `large-numbers-in-json` is new and published in the registry. Eight JSON, CSV and number pages link to the new guide, and the JSON guides link to each other. No page-by-page review is recorded. `tests/unit/guide-content.test.ts` checks the JavaScript messages, values and tool claims. The Python, Go, PHP and jq results were run by hand on Python 3.13, 64-bit PHP and jq 1.7.

**Guide links and sharing images (founder request, 2026-12-23):** new guide `jwt-base64url`; `twitter:image` on every page; a sharing image per guide; related guides moved up on tool pages; tool and guide links go both ways. The leads of URL Encoder, URL Decoder, Case Converter, Hash Generator, JSON Repair, JSON to TypeScript, HTML Entity Encoder, Regex Tester, SQL Formatter and SQL Minifier now say what the tool does. The Python results in the new guide were run by hand; `tests/unit/guide-content.test.ts` checks the rest.

**Listing and guide gaps (founder, 2026-12-24):** a test now compares `/tools`, search and the homepage category tiles with the registry; nothing was missing. YAML Validator links to `json-vs-yaml`. `/guides` is grouped by topic (`src/content/guide-topics.ts`). Five new guides: `sql-quotes`, `css-minify-gzip`, `password-length`, `image-formats` and `css-color-formats`, published under the standing permission of 2026-12-23 and not read by the founder yet. Lorem Ipsum Generator has no guide on purpose: its page already covers the subject. The database errors were run by hand on PostgreSQL (PGlite), MySQL 8.0 and SQLite; the SQL Server statements come from its documentation. The CSS sizes were measured once with Node's zlib.

**Tools beyond images and PDF (founder, 2026-12-24: "explore as many tools as possible"):** first round: QR Code Generator, CSV to Excel, Excel to CSV, cURL Converter, JSONPath Tester and Chmod Calculator (ADR-078, TESTING.md §59), published in the registry. Second round: JSON to C#, Java, Python, Go, Kotlin and Dart, TOML to JSON and back, JWT Encoder, Bcrypt Generator, PX to REM Converter, Invisible Character and Invisible Character Detector (ADR-081, TESTING.md §62). The texts were not read by the founder yet. Third round: Discord Timestamp, Morse, Roman Numerals, Data Size, Color Contrast, ASCII Table, HTTP Status Codes, CSS Gradient, CSV to SQL, CSV to Markdown, JSON to Excel and HTML to Markdown (ADR-084, TESTING.md §65).

**26 tools chosen by the founder (2026-12-25).** Batch 1: Random Number Generator, Age Calculator, Date Calculator, Aspect Ratio Calculator, Hex and Binary Calculator and Time Zone Converter, published in the registry under the standing permission; the founder has not read the texts yet. Batch 2: Fancy Text Generator, Text Repeater, Caesar Cipher and ROT13, Keyboard Tester, Color Palette Generator and Password Strength Checker (no analytics; founder, 2026-12-25). Batch 3: Barcode Generator, QR Code Scanner, CSV Viewer, Base64 to PDF, Text to PDF and Markdown to PDF (ADR-087). Batch 4: HEIC to JPG (ADR-089), Signature, Passport Photo and Collage Maker. Batch 5: Video to GIF, GIF Compressor, Audio Cutter (ADR-090). Mermaid Editor (ADR-091). Added by the founder on 2026-12-25: UUID and ULID Decoder, JSONL Viewer.

## Estimates (revised in audit, AUD-03)
Arithmetic from the tables above (low–high, ×6 h/d):

| Block | Days | Hours |
|---|---|---|
| Prompts 03–12 (foundation + JSON Minifier) | ~40–51 | ~240–305 |
| Prompts 13–18 (39 tools incl. new templates) | ~85–150 | ~510–900 |
| Prompts 19–25 (audits, deploy, indexing, ads) | ~15–27 | ~95–160 |
| **Total, full 40-tool catalogue** | **~140–228** | **~845–1,365** |
| Option: launch after foundation + ~13 small/medium tools (Prompts 13a/15/17 subset, ~20–30 d) + audits/deploy | ~75–108 | ~450–650 |

The earlier provisional 148–259-hour figure covers roughly Prompts 03–12 only; it is not achievable for the full roadmap at production quality. Assumptions: one developer; AI assistance speeds code writing but not verification, content review or manual accessibility testing; no rework from late design changes; external waits (AdSense approval, legal review, keyword research) excluded. Main uncertainty: L-sized tools and documentation review. Re-estimate after Prompt 12 from measured velocity.

Parallelisable (if a second person or founder time is available): content writing/review and guides; keyword research (ADR-028); legal pages; Stitch screenshot export and design confirmations; manual accessibility testing.

---

## Recovery Checkpoints — Prompts 13F–13J (JSON Category Completion)
- **Baseline verified:** 40 registered tools (`json-minifier` published + `2` published guides; `11` implemented JSON drafts; `28` remaining incomplete tools).
- **Checkpoint 13F (Done, 2026-12-16):**
  - **13F.1 Development discovery (`pnpm dev` only):** Added `src/layout/dev-discovery.ts` (`isEligibleDevTool`, `getActiveRegistry`) promoting the 12 complete JSON tools in `import.meta.env.DEV` with dev-only `Draft` badges across Home, `/tools`, `/json-tools`, `/yaml-tools`, `/xml-tools`, `/search-index.json` + Command Palette, Favorites, Recently Used, Tool H1, and Related Tools; excluded all 28 incomplete tools; verified preview/production `dist/` leaks zero drafts or `Draft` markup.
  - **13F.2–13F.3 Functional & independent correctness:** Fixed CSV flattened/literal column collision (`a.b` vs `a.b (2)`), Diff extreme-exponent precision via `BigInt` + `summary` cap consistency, Viewer WAI-ARIA `ArrowDown`/`ArrowUp` DOM focus movement, and JSON Repair's `50` inline displayed / `10,000` tracked repair limit (`REPAIR_CHANGE_LIMIT`) + undoable `"Apply repaired JSON to input"`. Added pinned test-only `devDependencies` `yaml@2.9.1` (ISC) and `sax@1.6.1` (BlueOak-1.0.0) for independent YAML 1.2 and XML 1.0 oracle tests.
  - **13F.4 Performance & security:** Profiled 4× CPU-throttled Chromium benchmarks across all 12 tools; fixed $O(n^2)$ shape-name loop in `json-to-typescript` (`9,565 ms` → `478 ms` for `1 MiB` arrays); verified strict CSP, XSS inertness, URL/storage privacy, and zero React/CodeMirror on discovery pages.
- **Checkpoint 13G (Done, 2026-12-16):**
  - Audited all 12 tools across `320`, `390`, `768`, `1024`, `1280`, `1440` px widths, light & dark modes, 200% zoom reflow, `prefers-reduced-motion`, and WCAG 2.2 AA (`@axe-core/playwright`).
  - Fixed mobile `<Message>` action wrapping (`src/islands/workspace/parts.tsx`), omitted irrelevant output/percentage expansion stats on report-mode tools (`json-validator`), and added `Limit exceeded` badge distinction (`src/islands/workspace/ToolWorkspace.tsx`). Organized screenshots captured per tool under `playwright-report/review-13g/<tool-id>/`.
- **Checkpoint 13H (Done — At Mandatory Founder Approval Gate, 2026-12-16):**
  - Audited all 12 tool SEO titles, descriptions, H1s, definitions, examples, FAQs, canonicals, JSON-LD, breadcrumbs, and internal links; fixed `json-to-xml` meta description length (`173` → `153` chars, resolving a `check:seo` blocker) and tightened 5 remaining draft titles/descriptions within ideal `<= 60 / <= 160` targets without altering published `json-minifier` or approved guides.
  - **Next action:** Present the Founder Review Package and **STOP** for explicit founder approval of the `11` draft JSON tools (plus any proposed guide link updates) before executing **13I (Approved Registry Publication)** and **13J (Final Regression, Lighthouse & Handover)** — do NOT proceed to Prompt 14 without approval. *(Done: approved and published in 13I.)*
- **Checkpoint 13I (Done, 2026-12-16 — Founder Approval Recorded):**
  - Published all 11 founder-approved JSON tools (`status: 'published'`, `lastMeaningfulModified: '2026-12-16'`) and approved their documentation entries (`review: { status: 'approved', reviewer: 'Founder', date: '2026-12-16' }`). Registry totals: `12` published tools (`json-tools` `12`, plus `xml-tools` `1` and `yaml-tools` `1` via `secondaryCategories`), `2` published guides, `28` remaining drafts excluded cleanly (`20` indexable URLs in `sitemap.xml` + `404.html` `noindex` = `21` built `.html` files). Approved guides (`json-minification.md`, `fix-invalid-json.md`) kept unchanged per scope.
- **Checkpoint 13J (Historical baseline 2026-12-16; remediated in Prompt 14.0):**
  - Verified local post-publication regression (`check`, `lint`, `check:registry`, `1,287` unit/integration tests, preview & production `build`/`check:build`/`check:seo`, `60/60` production E2Es, 5-browser `test:e2e:json-tools`, `test:e2e:workspace`, `test:e2e:fixtures`, `bench:search`, `pnpm audit --prod`), plus Lighthouse `13.8.0` across all 18 production routes (`100` Perf on all 12 tools + `99–100` discovery, `100` A11y/BP/SEO, `CLS 0.0000`) and restored preview `noindex` build in `dist/`. *(Post-commit hosted CI on `c3d8edd` later surfaced 3 unit failures from missing clean-checkout `.astro/data-store.json`; see Prompt 14.0 below.)*

## Recovery Checkpoints — Prompt 14.0 (Corrective Engineering Checkpoint, 2026-12-17)
- **Clean-checkout CI root cause & determinism (`tests/setup/astro-content-sync.ts`, `vitest.config.ts`):** `pnpm check` (`astro sync`) populates `node_modules/.astro/data-store.json` (`isDev = false`), whereas Vitest (`getViteConfig`, Vite `command: 'serve'`) loads `astro:content` from `.astro/data-store.json` (`isDev = true`). Added a Vitest `globalSetup` running `astro sync` cleanly via Astro CLI and populating `.astro/data-store.json`; reproduced the 3 `c3d8edd` failures in an isolated fresh clone and verified `3×` consecutive clean-state `pnpm test` runs pass without prior build/dev caches.
- **Node engine & CI extension (`.node-version`, `package.json`, `.github/workflows/ci.yml`):** Pinned `.node-version` to verified Node 24 LTS `24.24.0` and updated `package.json` `engines.node` to `^22.23.4 || ^24.16.0 || >=26.3.0`. Extended `verify` (PR + `main`) to build `dist-fixtures/` once and run Chromium desktop/mobile E2E across `test:e2e`, shared workspace (`tests/e2e-workspace`), Minifier, Formatter, and all 12 JSON tools (`tests/e2e-json-tools`); added `cross-browser` job (Firefox, Desktop WebKit, iPhone 13) on `main`/nightly/`workflow_dispatch`.
- **URL reconciliation & `"Data handling"` links:** Confirmed `dist/sitemap.xml` (`20` indexable URLs) + `dist/404.html` (`noindex, nofollow`, no canonical, excluded from sitemap) = `21` HTML files. Added missing `WorkspaceFooter` (`Data handling` -> `#limits-and-resource-protection`) to `JsonViewer.tsx` and `JsonDiff.tsx`, sharing `WorkspaceFooter` from `src/islands/workspace/parts.tsx`, and asserted target attachment across all 12 JSON tools in `json-audit-interactive.spec.ts`.
- **JSON Viewer bottleneck & protocol (`EngineResult.data`, `PackedViewerTree`, `viewer-bench.spec.ts`):** Eliminated `JSON.stringify` + synchronous main-thread `JSON.parse` + eager per-node objects/`path` strings/`childIds` arrays (`near-limit-450k-nodes` 4×-CPU wall median `2,182 → 369 ms`, max timer drift `1,684 → 104 ms`, `large-2MiB-objects` `982 → 228 ms`, cumulative JS heap `308.31 → 88.64 MiB`).
- **Prompt 14 readiness:** Withheld locally pending founder review, push, and green hosted GitHub Actions run on the updated commit. *(Update 2026-12-18: Prompt 14.0 `126252d` and PR #1 `54e8b4d` passed hosted GitHub Actions CI `verify` + `cross-browser` on `origin/main`.)*

## Recovery Checkpoints — Prompt 14 (XML and SQL Utilities, branch `prompt-14-xml-sql-tools`)
- **Checkpoint 14A (Done, 2026-12-18):** Verified `origin/main` (`54e8b4d`) hosted CI pass via `gh run view 50001988730` (`verify` + `cross-browser` green). Recorded `ADR-040` in `docs/DECISIONS.md` selecting zero-dependency in-house iterative XML 1.0 + Namespaces parser (`sax@1.6.1` dev-only independent oracle), dialect-aware SQL state-machine lexer/formatter/minifier (`standard`/`postgresql`/`mysql`), and `@codemirror/language` `StreamLanguage` (`xml`/`sql`) extensions (`src/islands/workspace/editor-languages.ts`, `CodeEditor.tsx`, `ToolWorkspace.tsx`). Note missing/contradictory docs flagged at Step 0 (`ADR/` directory → `docs/DECISIONS.md`; `check_list.txt` omits slugs; `ADR-028` XML/SQL research unavailable; no runtime packages added outside founder-approved scope).
- **Checkpoint 14B (Done, 2026-12-18):** Implemented iterative XML 1.0 + Namespaces parser & serializer (`src/engines/xml-shared/parser.ts`, `serialize.ts`), four engines + workers (`xml-format`, `xml-minify`, `xml-validate`, `xml-to-json`), route-lazy islands (`XmlFormatter.tsx`, `XmlMinifier.tsx`, `XmlValidator.tsx`, `XmlToJson.tsx`, wired in `registry.ts`), draft registry entries, and `src/content/tools/xml-*.md`. Enforced DTD/external-entity blocking, `xml:space="preserve"` & mixed-content preservation, `2,500`-depth / `500,000`-node / `10 MiB` input / `20 MiB` output caps, and independent `sax@1.6.1` oracle parity tests.
- **Checkpoint 14C (Done, 2026-12-18):** Implemented dialect-aware SQL state-machine tokenizer & transform engine (`src/engines/sql-shared/tokenizer.ts`, `transform.ts`), two engines + workers (`sql-format`, `sql-minify`), route-lazy islands (`SqlFormatter.tsx`, `SqlMinifier.tsx`, wired in `registry.ts`), draft registry entries, and `src/content/tools/sql-*.md`. Verified `standard`/`postgresql`/`mysql` lexing, `$tag$` dollar quotes, `/*+ ... */` hints, MySQL `/*!... */` executable comments, line-comment newline preservation, and verbatim non-whitespace token parity. Registry counts verified at `40` total / `18` implemented (`12` JSON + `4` XML + `2` SQL) / `12` published / `28` drafts / `22` remaining unimplemented; updated `tests/registry/catalogue.test.ts` and `tests/unit/dev-discovery.test.ts` accordingly.
- **Checkpoint 14D (Done, 2026-12-18):** Added `tests/unit/xml-sql-audit.test.ts`, `playwright.xml-sql.config.ts`, `tests/e2e-xml-sql/xml-sql.spec.ts`, and `tests/e2e-xml-sql/xml-sql-bench.spec.ts`; wired `test:e2e:xml-sql` into `package.json` and `.github/workflows/ci.yml` (`verify` + `cross-browser`). Visually inspected desktop light/dark, warning/invalid, and mobile screenshots under `playwright-report/prompt-14/<tool-id>/` and passed all 5 browser engines (`chromium`, `chromium-mobile`, `firefox`, `webkit`, `mobile`) with WCAG 2.2 AA axe + strict CSP.
- **Checkpoint 14E (Done, 2026-12-18 — Merged `2f733c6`):** Completed 4× CPU-throttled XML/SQL benchmarks (`docs/TESTING.md §19`), verified full regression matrix, opened PR #2 (`verify` hosted CI green), merged to `origin/main` (`2f733c6`, post-merge CI run `50238361138` green), and checked off `Prompt 14` in `docs/check_list.txt`.

## Recovery Checkpoints — Prompt 15 (Encoding and Decoding Tools, branch `prompt-15-encoding-tools`)
- **Step 0 & ADR-016 check:** Verified `origin/main` (`2f733c6`) hosted CI green (`50238361138`); checked off `Prompt 14` in `docs/check_list.txt`. Confirmed actual registry catalogue has `40` total registered tools (encoding tools already pre-registered as drafts; post-Prompt-15 target is `40` registered / `23` implemented per `docs/EXECUTION_ROADMAP.md`, not `45` registered). Applied `ADR-016` planning default (separate paired pages with a `"Switch to Encoder/Decoder"` link carrying no user input in `src/pages/[slug].astro`, zero external dependencies needed).
- **Checkpoint 15A (Done, 2026-12-18):** Implemented byte-based RFC 4648 Base64 encoder & strict Base64/Base64URL decoder (`src/engines/base64-shared/index.ts`, `base64-encode/`, `base64-decode/`, workers, `Base64Encoder.tsx`, `Base64Decoder.tsx`, draft registry + docs). Extended `controller.ts` + `ToolWorkspace.tsx` for raw binary file byte uploads (`binaryUpload`, bypassing BOM/line-ending alteration) and safe binary `.bin` downloads without rendering binary/image previews. Verified RFC 4648 §10 vectors, non-Latin1/emoji encoding, seeded property round-trips, `pnpm check`, `pnpm lint`, and `4/4` unit suites (`42/42` tests).
- **Checkpoint 15B (Done, 2026-12-18):** Extracted shared `firstLoneSurrogateOffset` into `src/workspace/utf8.ts` and implemented RFC 3986 URL Encoder (`encodeURIComponent` component vs `encodeURI` full URL + optional `+` space encoding, `5 MiB` input cap) & safe URL Decoder (position-exact malformed `%XX` / invalid UTF-8 diagnostics without throwing `URIError`, literal `+` preserved unless form mode enabled, double-encoding `URL_DOUBLE_ENCODING_HINT`, workers, `UrlEncoder.tsx`, `UrlDecoder.tsx`, draft registry + docs). Verified `pnpm check` (`314` files, `0` errors), `pnpm lint`, and `5/5` unit suites (`27/27` tests).
- **Checkpoint 15C (Done, 2026-12-18):** Implemented JWT Decoder (`src/engines/jwt-decode/`, worker, `JwtDecoder.tsx`, draft registry + docs) reusing lossless `scanJson`/`parseJsonAst` + `decodeBase64Strict`. Decodes compact JWS into Header JSON, Payload Claims JSON, raw Base64URL signature + byte count, and UTC timestamps/expiry deltas (`exp`/`iat`/`nbf`), shows prominent `"Signature is NOT verified"` warning, flags `alg: "none"`, treats 5-part compact JWE tokens as `"Encrypted token (JWE, 5 parts) — cannot decode"`, enforces zero network/storage/logging, and passes RFC 7519 vectors, `pnpm check`, `pnpm lint`, `pnpm check:registry`, and `dev-discovery` (`23` dev-eligible / `17` incomplete).
- **Checkpoint 15D (Done, 2026-12-18 — Merged `d63e0a2`):** Added `tests/unit/encoding-audit.test.ts`, `playwright.encoding.config.ts`, `tests/e2e-encoding/encoding.spec.ts`, and `test:e2e:encoding` (`package.json`, `.github/workflows/ci.yml`). Fixed `ToolLayout.astro` 320px overflow, opened PR #3 (`verify` CI green), merged to `origin/main` (`d63e0a2`, post-merge CI run `50247281418` green), and checked off `Prompt 15` in `docs/check_list.txt`.

## Recovery Checkpoints — Prompt 16 (HTML and CSS Utilities, branch `prompt-16-html-css-tools`)
- **Step 0 check:** Verified `origin/main` (`d63e0a2`) hosted CI green (`50247281418`); checked off `Prompt 15` in `docs/check_list.txt`.
- **Checkpoint 16A (Done, 2026-12-18):** Implemented zero-dependency in-house HTML Entity Encoder & Decoder (`src/engines/html-entity-shared/whatwg-entities.ts` packing all `2,125` WHATWG HTML5 named entities and `106` legacy semicolon-optional references, `11.7 KiB` gzip; `html-entity-encode/`, `html-entity-decode/`, workers, `HtmlEntityEncoder.tsx`, `HtmlEntityDecoder.tsx`, `ADR-016` switch links in `src/pages/[slug].astro`, draft registry + docs). Never uses `innerHTML`/`DOMParser`; validates all `2,125` named entities against independent `entities@9.0.0` spec oracle, Windows-1252 `0x80–0x9F` / `0x00` / surrogate / `>0x10FFFF` replacements, legacy attribute context, and seeded Unicode property round-trips (`pnpm check`, `pnpm lint`, `2/2` Vitest files / `10/10` tests pass).
- **Checkpoint 16B (Done, 2026-12-18):** Recorded `ADR-041` (evaluating Prettier standalone HTML `78.3 KiB` gzip / CSS `74.3 KiB` gzip, `csso`, and `lightningcss-wasm` vs zero-dep in-house engines) and `ADR-042` (`RISKS.md D13` evaluation for HTML Minifier) in `docs/DECISIONS.md`. Extended `src/islands/workspace/editor-languages.ts` with CSP-safe `html` & `css` `StreamLanguage` highlighters (`0` new deps) and implemented in-house `html-format` engine, worker, `HtmlFormatter.tsx`, draft registry & docs supporting `2`/`4`/`tab` indent and `wrapWidth` attribute wrapping, verbatim `<pre>`/`<textarea>`/`<script>`/`<style>` preservation, inline phrasing spacing integrity, `1,000`-depth / `500,000`-node / `10 MiB` input / `20 MiB` output caps, inert text output, and idempotence (`pnpm check`, `pnpm lint`, `html-format` unit suite pass).
- **Checkpoint 16C (Done, 2026-12-18):** Implemented zero-dependency in-house CSS Formatter & safe CSS Minifier (`src/engines/css-shared/index.ts`, `css-format/`, `css-minify/`, workers, `CssFormatter.tsx`, `CssMinifier.tsx`, wired in `src/islands/workspace/registry.ts`, draft registry entries + docs). CSS Formatter preserves comments, `@media`/`@supports`/nested selectors, custom properties, `calc()`, and cascade declaration order (`2`/`4`/`tab` indent, idempotent). CSS Minifier defaults `restructure` to off (whitespace & standard `/* */` removal only while preserving `/*! */` banners, custom properties incl. empty `--var: ;`, `@media` keyword spaces, descendant `:pseudo` spacing, and `calc()` `+`/`-` math spaces), verifies minified output parses cleanly via independent `prettier/plugins/postcss` oracle tests, and documents exact behavior per level (`pnpm check`, `pnpm lint`, `2/2` CSS unit suites pass).
- **Checkpoint 16D (Done, 2026-12-18):** Formalized `html-minifier` deferral note in `src/registry/tools/html-minifier.ts` (`ADR-042`, `RISKS.md D13`; keeps `40` registry entries with `html-minifier` unimplemented `draft`, leaving `39` non-deferred active entries after `json-repair` shipped in 13D). Updated `tests/registry/catalogue.test.ts` (`28` implemented / `12` published / `28` drafts / `12` unimplemented), `tests/unit/dev-discovery.test.ts` (`28` eligible / `12` incomplete), added `tests/unit/html-css-audit.test.ts`, `playwright.html-css.config.ts`, `tests/e2e-html-css/html-css.spec.ts`, and extended `.github/workflows/ci.yml` (`verify` + `cross-browser`). Captured and inspected Prompt 16 desktop light/dark, mobile, and invalid screenshots (`playwright-report/prompt-16/<tool-id>/`) and measured `dist-fixtures/_astro/` route bundles (`1.17–13.45 KiB` gzip). Verified full regression matrix (frozen install, audit, check, lint, check:registry, 1,364 unit tests, preview & prod builds/SEO guards, all Playwright suites) and restored preview `noindex` build.

## Recovery Checkpoints — Prompt 17 (Generators and Text Utilities, branch `prompt-17-generators-text-tools`)
- **Step 0 check:** Verified `origin/main` (`08cdcb2`, PR #4 merged) hosted CI green (`50277472707`); checked off `Prompt 16` in `docs/check_list.txt`. Confirmed `src/engines/json-diff/index.ts` is AST structural diff (no sequence Myers/LCS code).
- **Checkpoint 17A (Done, 2026-12-18):** Implemented reusable `GenerateWorkspace.tsx` (`template: 'generate'`, zero input editor, Web Crypto options form, single-row & bulk Copy/Download, computed entropy bar, zero storage) and `StatsWorkspace.tsx` (`template: 'stats'`, input CodeEditor + `<dl>` metrics grid + assumption banner, Copy summary/Download JSON, manual-first `Auto-count`, worker-backed). Extracted shared `CompareEditors.tsx` and refactored `JsonDiff.tsx` to reuse it while preserving all selectors. Updated `WorkspaceHost.astro`, `src/pages/[slug].astro`, and `ToolDocumentation.astro` (`Settings` label & no misleading byte-ratio badge when `io.input.length === 0`).
- **Checkpoint 17B (Done, 2026-12-18):** Implemented zero-dependency Web Crypto generators (`src/engines/random-shared/`, `uuid-generate/`, `password-generate/`, `random-string-generate/`), islands (`UuidGenerator.tsx`, `PasswordGenerator.tsx`, `RandomStringGenerator.tsx`), wired in `src/islands/workspace/registry.ts`, draft registry entries (`worker: 'never'`), and docs. Shared `randomIntBelow` uses rejection sampling with zero modulo bias and zero `Math.random()` usage; `uuid-generate` uses `crypto.randomUUID` (v4 default) and in-house RFC 9562 v7 monotonic sub-millisecond batch ordering (`0` new runtime deps); `password-generate` supports `8–128` length, class toggles, ambiguous exclusion, required-class Fisher-Yates shuffle, and computed pool entropy; `random-string-generate` shares the sampler with charset deduplication, entropy display, and `<128`-bit cryptographic key warnings.
- **Checkpoint 17C (Done, 2026-12-18):** Implemented `case-convert` (`src/engines/case-convert/`, worker, `CaseConverter.tsx`, draft registry + docs) supporting `UPPER`/`lower`/`Title`/`Sentence`/`camel`/`Pascal`/`snake`/`kebab`/`CONSTANT` via locale-independent `Intl.Segmenter` root boundaries + acronym/digit rules (`HTTPServer`, digits, caseless scripts, Turkish `i`/`I`). Selected dedicated `StatsWorkspace` (`template: 'stats'`) over `transform` for `word-count` (`src/engines/word-count/`, worker, `WordCounter.tsx`, draft registry + docs), reporting `Intl.Segmenter` word, grapheme, no-space grapheme, exact UTF-8 byte, line, paragraph, approximate sentence, and `200 WPM` reading-time counts cleanly across CJK & ZWJ emoji inputs.
- **Checkpoint 17D (Done, 2026-12-18):** Recorded `ADR-043` (Prompt 17 template choices + UUID v7 in-house RFC 9562) and `ADR-044` (`diff`/`jsdiff@9.0.0` evaluated vs in-house linear-space Myers `O((N+M)D)`; shipped zero-dep in-house Myers). Implemented `text-diff` (`src/engines/text-diff/`, worker, `TextDiff.tsx` reusing `CompareEditors.tsx` with side-by-side `>= lg` and unified `< lg` views rendered strictly as escaped text). Updated `tests/registry/catalogue.test.ts` (`34` implemented / `12` published / `28` drafts / `6` remaining unimplemented incl. deferred `html-minifier`), `tests/unit/dev-discovery.test.ts` (`34` eligible / `6` incomplete), added `tests/unit/generators-text-audit.test.ts`, `playwright.generators-text.config.ts`, `tests/e2e-generators-text/generators-text.spec.ts`, and extended `.github/workflows/ci.yml`. Captured/inspected screenshots (`playwright-report/prompt-17/<tool-id>/`) and verified full regression matrix + restored preview `noindex` build.

## Recovery Checkpoints — Prompt 18 (YAML and Advanced Developer Utilities, branch `prompt-18-yaml-advanced-tools`)
- **Step 0 check:** Verified `origin/main` (`ddbe7ad`, PR #5 merged) hosted CI green (`50296813386`). Checked off `Prompt 17` in `docs/check_list.txt`. Reconciled two flagged doc contradictions per `AGENTS.md §1a`: updated `docs/PROMPT_GENERATION_RULES.md` line 10 to align with `AGENTS.md §6` standing authorization, and annotated `docs/EXECUTION_ROADMAP.md` Prompt 18 target (`39` of `40` active/implemented, keeping `html-minifier` deferred per `ADR-042`).
- **Checkpoint 18A (Done, 2026-12-18):** Recorded `ADR-045` evaluating promoting `yaml@2.9.1` (`78.69 KiB` gzip browser dist, currently `devDependencies` only) vs zero-dependency in-house YAML 1.2 Core Schema parser (`src/engines/yaml-shared/`). Implemented `yaml-format` (`2`/`4` indent, `#` comment preservation, multi-doc, anchors/aliases, Core booleans) and `yaml-to-json` (multi-doc array/first, `YAML_NON_STRING_KEY` warnings, prototype-safe `__proto__` emission, alias-bomb `100`-expansion/`200k`-node cap, custom-tag rejection, tab-indent/line-col diagnostics), plus `yaml` `StreamLanguage` syntax highlighting, `YamlFormatter.tsx`, `YamlToJson.tsx`, draft registry entries, docs, and `yaml@2.9.1` oracle parity tests.
- **Checkpoint 18B (Done, 2026-12-18):** Implemented reusable `FormConvertWorkspace.tsx` (`template: 'form-convert'`) and updated `WorkspaceHost.astro` skeletons for `form-convert` and `regex`. Built `unix-timestamp` (`src/engines/unix-timestamp/`, `UnixTimestampConverter.tsx`, `worker: 'never'`, draft registry + docs) implementing timestamp↔ISO 8601/RFC 2822 conversion, `>= 1e11` auto-detection of ms vs seconds, `Intl.DateTimeFormat` DST-aware timezone output, `Intl.RelativeTimeFormat` delta, and negative/post-2038/JS-Date-bound checks.
- **Checkpoint 18C (Done, 2026-12-18):** Recorded `ADR-046` evaluating cron parser dependencies vs zero-dependency in-house 5-field POSIX/Vixie engine (`src/engines/cron-parse/`, `CronParser.tsx`, draft registry + docs). Supports POSIX minute/hour/DOM/month/DOW (including `0`/`7` Sunday & month/weekday names), POSIX DOM-or-DOW union semantics, Vixie shortcuts (`@hourly`, `@daily`, `@weekly`, `@monthly`, `@yearly`/`@annually`/`@midnight`), plain-English descriptions, 5-field expanded range breakdown, and DST-aware upcoming run calculation via `Intl.DateTimeFormat`, while rejecting 6/7-field and Quartz (`?`, `L`, `W`, `#`) syntax with explicit `CRON_UNSUPPORTED_DIALECT` diagnostics.
- **Checkpoint 18D (Done, 2026-12-18):** Implemented reusable `RegexWorkspace.tsx` (`template: 'regex'`) and `regex-test` worker engine (`worker: 'always'`, `workerThresholdBytes: 0`, `2.5 s` hard termination timeout, zero `eval`/`new Function`). Built `RegexTester.tsx`, wired in `registry.ts`, updated `src/registry/tools/regex-tester.ts` (`draft`), and created `src/content/tools/regex-tester.md` supporting ECMAScript flags (`g`, `i`, `m`, `s`, `u`, browser-detected `v`, `y`), `[start..end]` match indices, numbered/prototype-safe named capture groups, zero-length match advancement, `1,000`-match/`512 KiB`-input/`2 MiB`-replace caps, and ReDoS worker timeout termination + recovery tests.
- **Checkpoint 18E (Done, 2026-12-18):** Updated `tests/registry/catalogue.test.ts` and `tests/unit/dev-discovery.test.ts` (`39` implemented / `12` published / `28` drafts / `1` deferred unimplemented `html-minifier`), added `tests/unit/yaml-advanced-audit.test.ts`, `tests/perf/yaml-advanced.perf.ts`, `playwright.yaml-advanced.config.ts`, and `tests/e2e-yaml-advanced/yaml-advanced.spec.ts`, and extended `.github/workflows/ci.yml` (`verify` + `cross-browser`). Fixed `<dl>` ARIA child structure in `FormConvertWorkspace.tsx` (moving per-row copy button inside `<dd>` and fixing non-monospace prose wrap) and aligned `RegexWorkspace.tsx` error status badge/panel height after screenshot inspection. Verified 5-browser Playwright E2E incl. real browser worker ReDoS termination (`5 passed`), captured visual screenshots (`playwright-report/prompt-18/`), measured `dist-fixtures/_astro/` bundle sizes (`1.44–5.49 KiB` gz), ran full regression matrix (`pnpm install --frozen-lockfile`, `pnpm audit --prod --audit-level high`, `check`, `lint`, `check:registry`, `test`, preview + prod `build`/`check:build`/`check:seo`, all Playwright suites), restored preview `noindex` build, and updated `docs/TESTING.md` & `docs/RISKS.md`.

## Recovery Checkpoints — Privacy and Terms review (branch `enhancement/privacy-terms-review`)
- **L1–L5 (Done, 2026-12-22):** facts checked against the code and the preview host, both pages revised, tables and contents list improved, tests extended (`docs/TESTING.md §29`).
- **L6 (Done, 2026-12-22):** the founder approved merging PR 25. Before launch: set up and test email forwarding, check the Cloudflare dashboard, decide on a legal review (`docs/legal/README.md`).

## About and Contact review (branch `claude/project-thread-jhxlqd`)
- **Text and tests (Done, 2026-12-22):** claims checked against the code, both pages revised (`docs/TESTING.md §33`).
- **Superseded (2026-12-23):** included in the plain-language revision below.

## Plain-language revision of the four site pages (branch `claude/project-thread-8scgg7`)
- **Text and tests (Done, 2026-12-23):** About, Contact, Privacy and Terms rewritten; the operator's name and country removed (`docs/TESTING.md §34`, `docs/legal/README.md`).
- **Approved (2026-12-23):** the founder chose "Merge as written" for PR 32. This is not a legal review and not approval of a production deploy.

## Site-wide content pass (branch `content/site-wide-editorial-improvements`)
- **Merged (2026-12-23):** all 46 tool pages audited, PR 38 merged with the founder's OK. Status per page, engine defects and open sign-off: `docs/content-audit-progress.md`.

## Tool options in view (branch `claude/project-thread-vikziv`)
- **Design (approved 2026-12-24):** the founder chose the panel for three or more options, the row for one or two, and the sheet on phones (ADR-061, `docs/DESIGN.md §5.6a`).
- **Implementation and tests (Done, 2026-12-24):** all tool workspaces; new tests in `tests/e2e-json-tools/settings.spec.ts`. Still to check by hand: the sheet on a real iPhone.

## Improvements to existing tools (branch `claude/project-thread-r8mkux`)
- **Approved (2026-12-24)** by the founder, to be built one by one.
- **JSON Diff inside the documents (Done, 2026-12-24):** ADR-068, `docs/TESTING.md §53`.
- **Text Diff in the same view (Done, 2026-12-24):** changed words marked, `docs/TESTING.md §54`.
- **JSON Diff extras (Done, 2026-12-24):** lists by field or in any order, ignored fields, swap, report and JSON Patch. ADR-069, `docs/TESTING.md §55`.
- **Editors (Done, 2026-12-24):** find and replace, folding, remembered settings, JSON Lines. ADR-070, ADR-071, `docs/TESTING.md §56`.
- **Open in another tool in place (Done, 2026-12-24):** ADR-073, `docs/TESTING.md §57`.
- **Thirteen tools (Done, 2026-12-24):** Regex Tester, JSON Formatter, JSON to TypeScript, JSON to XML, Cron Expression Parser, Unix Timestamp Converter, CSV to JSON, Hash Generator, URL Decoder, UUID Generator, Word Counter, Password Generator, Case Converter. Details per tool in `docs/TOOLS.md`. ADR-074, `docs/TESTING.md §58`.

## PDF and image tools (branch `claude/project-thread-aa8lov`)
- **Approved (2026-12-24):** the founder asked for many more tools and leaves the choice, new packages and preview releases to Claude. Production needs the founder.
- **First seven PDF tools (Done, 2026-12-24):** Merge, Split, Organize, Compress, PDF to JPG, Protect, Unlock. ADR-079, `docs/TESTING.md §60`.
- **Crop, blur, metadata, merge, split, GIF (Done, 2026-12-25):** ADR-086, `docs/TESTING.md §66`.
- **Six more image tools (Done, 2026-12-25):** Rotate, Black and White, Watermark, Round Corners, PNG to ICO, Change DPI. ADR-083, `docs/TESTING.md §64`.
- **Eight more PDF tools (Done, 2026-12-24):** Add Page Numbers, Watermark, Rotate, Flatten, Pages per Sheet, Edit Metadata, Extract Images, PDF to Text. Same ADR and section.
- **Seven data visualization tools (Done, 2026-12-25):** Chart Maker, Pie Chart, Bar Graph and Line Graph Maker, Venn Diagram Maker, Word Cloud Generator, JSON Visualizer. New category `/chart-tools`. ADR-095 to ADR-097, `docs/TESTING.md §70`.
- **Crop, Sign and Redact PDF (Done, 2026-12-25):** `BoxStage.tsx` draws, moves and resizes boxes with mouse, touch and keyboard.

## Browser extension (branch `claude/project-thread-v22voa`)
- **Built (2026-12-25):** right-click actions, search popup and settings, ADR-100, `docs/TESTING.md §75`.
- **Open:** try it by hand in Chrome and Edge, a Privacy Policy section, developer accounts and store listings (founder), then the store IDs in `src/client/extension.ts`.
- **Flatten PDF keeps answers without a look (Done, 2026-12-26):** a form field that was saved without an appearance, or with an empty one, lost its answer without a warning, because the file was copied before the font was written.

## Lottie Viewer (branch `claude/project-thread-fi8x2b`)
- **Built for the preview (2026-12-26):** the tool, a hint in JSON Viewer and JSON Formatter, and a section in the guide on opening JSON files (founder's choice). ADR-106, `docs/TESTING.md §81`. Production needs the founder.
- **Later, if people use it:** GIF or video export, packed `.lottie` files.

## Guides that lead to the tools (branch `claude/project-thread-gv7k8h`)
- **Built for the preview (2026-12-26):** 26 guides name the fitting tool in one sentence near the top, and related tools have a short note and stand above "More guides" on phones. `docs/AEO.md §4`, `docs/TESTING.md §82`. Production needs the founder.

## Guides for the newer tools (branch `claude/project-thread-wg9nq5`)
- **Published in the registry (2026-12-28):** `compress-video-for-email`, `zip-not-smaller`, `gif-file-size`, `white-background-logo` and `csv-too-large-for-excel`, under the standing permission of 2026-12-23 and not read by the founder yet. New topic "File sizes and sending files". 35 tools name a thinly linked neighbour as a related tool, and eight older guides name one more tool. No address, title or description of an existing page changed. `docs/TESTING.md §85`. Production needs the founder.

## PDF and video tools in the one-card layout (branch `claude/project-thread-574zlk`)
- **Built for the preview (2026-12-28):** 27 PDF, video, GIF and audio tools have the joined card of ADR-111. ADR-113, `docs/TESTING.md §86`. Production needs the founder.

## Larger files and clearer messages (branch `claude/project-thread-0ilbfo`)
- **Built for the preview (2026-12-29):** most text tools take 25 or 50 MB in place of 2 to 10, show the whole result and update by themselves after a file is opened. ADR-120, `docs/TESTING.md §88`. Production needs the founder.

## Tool controls in view on a laptop (branch `claude/project-thread-imwq82`)
- **Built for the preview (2026-12-30):** the controls of every tool fit a window of 1366 × 637. Own values first, common values as buttons, chart settings in tabs, Hide settings, "Choose another …" beside Download, photos as samples, explanations on hover. ADR-122, `docs/DESIGN.md §5.6a`, `docs/TESTING.md §90`. Production needs the founder.
- **Big screens (2026-12-31):** no holes in the settings column, next tools in view, video tools hand their file on, HEIC to JPG and QR Code Scanner in the common card. ADR-123, `docs/TESTING.md §91`. Built for the preview; production needs the founder.
- **One calm look (2026-12-31):** fixed head of the settings panel, one height for empty tools, a sample in every file tool, "Drop more images here", "Your tools" and six tools per category on the homepage. ADR-124, `docs/TESTING.md §92`. The founder approved the preview and production.
- **New visitors (2027-01-01, ADR-128):** search understands everyday words, errors offer the fix, next tools under a result, new homepage headline, JSON Diff shows one text at a time on phones.
