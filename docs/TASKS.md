# Implementation Tasks

Authoritative for: task order, dependencies, prompt mapping, estimates and status. The founder's prompt sequence (`docs/check_list.txt`, Prompts 00–26) is the governing roadmap; tasks below are grouped by prompt. Status: `[ ]` todo · `[~]` in progress · `[x]` done (only with the Definition of Done met — AGENTS.md §3).

Tests, accessibility, security and documentation are part of every task (AGENTS R17). The audit prompts (12, 19–22) verify, they do not substitute.

Legacy phase names used in other docs: **Phase 0** = Prompts 00–02, **Phase 1** = Prompts 03–09 (foundation), **Phase 2** = Prompts 10–12 (workspace + JSON Minifier), later phases = Prompts 13+. Release labels R0–R3 are defined in PRD.md §5.

Effort unit: developer-days (d) of ~6 productive hours, one experienced developer with AI assistance. See §Estimates.

## Prompt 00–02 — Discovery, architecture, audit
- [x] T0.1 Stitch discovery (read-only), project `5490626456366120637`. *(Prompt 00)*
- [x] T0.2 Documentation set. *(Prompt 01)*
- [x] T0.5 Architecture audit and corrections — `docs/ARCHITECTURE_AUDIT.md`. *(Prompt 02)*
- [ ] T0.3 Founder decisions — see RISKS.md "Decision deadlines by prompt". Only the Prompt 03 items block Prompt 03.
- [ ] T0.4 Export Stitch screenshots (PNG, 12 screens) to `docs/design/stitch/` (manual, Stitch UI). Needed by Prompt 04.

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
| [ ] T1.6 | Island framework spike React vs Preact (ADR-004) — **moved to start of Prompt 07** (no island exists yet; founder kept installation out of Prompt 04) | — | 1–2 d |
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
| [ ] T1.9a (deferred: needs Cloudflare account + authorization) | **Preview deployment pipeline** (wrangler config, `_headers`, preview workflow, noindex, verify ADR-015/404 behaviour). Recommended here so later prompts test against real hosting; production stays in Prompt 23. | T1.8 | 1–1.5 d |

## Prompt 08 — Homepage, directory and categories
Completed (≈2 h agent time): ADR-019 finalised; discovery components and views; readiness gating; dev fixture catalogue + 26 fixture E2E tests; 50 production E2E tests; 170 unit tests. Bugs found and fixed by tests/visual review: missing space in "14 tools" badge, `max-w-2xl` colliding with the `2xl` spacing token (32 px), underlined CTA link, "All 1 tools" plural.
| [~] T1.13 | Home, `/tools` (full list, client filters, view toggle), category branch of `[slug]`, small-count states (**Note, Prompt 14.0 reconciliation:** `/about`, `/privacy`, `/terms`, `/contact` stubs listed in the original Prompt 08 table were NOT created in `src/pages/` — `src/layout/navigation.ts` explicitly deferred legal pages to Prompt 23 / Q5. Historical Prompt 08 results remain accurate for Home, `/tools`, `[slug]` categories, and small-count states.) | T1.7b, T1.8 | 3 d |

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
| [x] 13 JSON | **Completed all 12 JSON tools (`13A–13E`, 2026-12-16):** `json-minifier` published; `11` remaining JSON tools (`Formatter`, `Validator`, `Escape`, `Unescape`, `to CSV`, `to YAML`, `to XML`, `Viewer`, `Diff`, `to TypeScript`, `Repair`) implemented & audited as `draft` | `compare`, `tree` | 30–52 d |

Prompt 13 results (`json-minifier` published; 11 JSON tools implemented/audited as `draft`, 2026-12-16):
- **Shared infra:** `WorkspaceHost.astro`, `workspaceLoaders` (`registry.ts`), `initShareButton` (`share.ts`), `scanJson` (minify/format/validate modes), `parseJsonAst` (`json-shared/ast.ts`), `textLocation` (`location.ts`), and `ToolWorkspace` extensions (`inlineOnDesktop`, `outputMode: 'report'`, `outputLanguage`, `infos` log). Zero runtime dependencies added (`ADR-039`).
- **13A–13D implementations:** `json-formatter` (2/4/tab inline toolbar, 10/20 MiB limits), `json-validator` (report panel, 100k depth), `json-escape`/`json-unescape` (RFC 8259 §7 single-pass, surrogate handling), `json-to-csv` (RFC 4180 dot flattening, `CSV_FORMULA_INJECTION` warning + prefix guard), `json-to-yaml` (YAML 1.2 block/literal, ambiguity quoting, zero `!!`), `json-to-xml` (`<root>`/`<item>`, entity escape, `@attr`/`#text`, `XML_KEY_SANITIZED`, XML 1.0 char guard), `json-viewer` (WAI-ARIA tree, 500-row bounded window, search, JSONPath copy), `json-diff` (dual editors, exact-text vs big-int-safe numeric normalization, occurrence-paired duplicates, non-color indicators), `json-to-typescript` (strict `tsc`-verified interfaces/types, collisions/reserved words/precision warning), and `json-repair` (conservative rules, ambiguous refusal, line-by-line change log + `scanJson` revalidation).
- **13E category audit:** Audited SEO metadata uniqueness, alias uniqueness, doc-example parity, isolated 12-tool published fixture routing/breadcrumbs/search, route bundle isolation (`0` React/CM on discovery; `1.25–5.74 KiB` gzip per JSON island), and live `astro dev` routes. Ready for Prompt 14 (pending founder publication review of JSON drafts).
| [x] 14 XML & SQL | **Completed 6 draft tools (`14A–14E`, merged `2f733c6`, hosted CI run `50238361138` pass):** XML Formatter/Minifier/Validator/to JSON, SQL Formatter/Minifier (draft pending founder review) | — | 15–26 d |
| [x] 15 Encoding | **Completed 5 draft tools (`15A–15D`, merged `d63e0a2`, hosted CI run `50247281418` pass):** Base64 Encoder/Decoder, URL Encoder/Decoder, JWT Decoder (draft pending founder review) | — | 5–9 d |
| [x] 16 HTML & CSS | **Completed 5 draft tools (`16A–16D`, 2026-12-18):** HTML Entity Encoder/Decoder, HTML Formatter, CSS Formatter, CSS Minifier (draft pending founder review); HTML Minifier deferred per `ADR-042` / `RISKS.md D13` | — | 12–24 d |
| [~] 17 Generators & text | **Checkpoint 17A complete (`generate`, `stats`, shared `CompareEditors`); implementing 17B–17D tools (`2026-12-18`)** | `generate`, `stats` | 9–15 d |
| 18 YAML & advanced | YAML Formatter, YAML→JSON, Regex Tester, Unix Timestamp, Cron | `regex`, `form-convert` | 14–24 d |
*Deferral recommended (TOOLS.md deferral table, RISKS.md D13).
**Recommendation (AUD-02):** Prompt 13 contains three of the four highest-risk tools (Diff, TypeScript, Repair). Consider splitting it (13a: simple JSON tools; 13b: Viewer/Diff/TypeScript/Repair after Prompts 15 and 17) so that simple, high-reuse tools ship first. Founder decision; not applied.

## Prompts 19–22 — Audits
| 19 | Technical documentation & guides audit (AEO.md §6 checklist for every published tool) | 3–5 d |
| 20 | Security & privacy audit (SECURITY.md, dependency review, CSP on preview) | 2–4 d |
| 21 | SEO & AEO audit (SEO.md §10 on preview, Rich Results spot checks) | 2–3 d |
| 22 | Accessibility (manual SR/keyboard pass across templates), performance (TESTING.md §6), full regression matrix | 4–6 d |

## Prompt 23 — Cloudflare production deployment
| T1.9b | Production environment, custom domain, `www` redirect, headers, rollback test, launch checklist (DEPLOYMENT.md §10) | T1.9a, Prompts 19–22 | 1–2 d |
Legal pages final content (RISKS.md Q5) must be complete before this prompt.

## Prompt 24 — Analytics and search indexing
Search Console (DNS verification, sitemap), Bing; analytics only per ADR-011. 0.5–1 d.

## Prompt 25 — AdSense and consent
Gated on ADR-012 decision, approval and consent requirements (RISKS.md Q3). AdSlot live states, CSP changes, consent, with/without-ads evaluation. 3–6 d excluding approval wait.

## Prompt 26 — Keyword research and catalogue expansion
Ongoing. ADR-028 recommends a first research pass before Prompt 13.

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
  - **Next action:** Present the Founder Review Package and **STOP** for explicit founder approval of the `11` draft JSON tools (plus any proposed guide link updates) before executing **13I (Approved Registry Publication)** and **13J (Final Regression, Lighthouse & Handover)** — do NOT proceed to Prompt 14 without approval.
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
