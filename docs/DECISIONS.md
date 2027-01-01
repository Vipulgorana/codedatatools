# Architecture Decision Records

Status values: **Accepted** (build against it), **Proposed** (default to follow; confirm during the named task), **Open** (needs founder/owner decision; impact stated). Changing an Accepted ADR requires a new ADR that supersedes it.

Compatibility facts below were checked against official documentation on 2026-12-15 (sources at end). Package versions are intentionally **not** stated; T1.1 pins the then-current stable releases and records them in the lockfile.

---

## ADR-001 Static output, no backend — Accepted
**Decision.** Astro with `output: 'static'`. No server runtime, database, auth or server-side processing in the initial release.
**Why.** Every catalogue tool can run in the browser; static HTML is the best fit for crawlability, CWV and cost.
**Consequences.** Anything needing a server (premium accounts, URL fetching, shared links) requires a new ADR. Search, favorites and recents are client-side.

## ADR-002 Hosting: Cloudflare Workers Static Assets (assets-only) — Accepted
**Decision.** Deploy `dist/` as an assets-only Worker (`assets.directory = "./dist"`, no `main`), `not_found_handling = "404-page"`, `_headers` and `_redirects` files in the output.
**Why.** Cloudflare documents this as the path for static Astro sites; the Astro Cloudflare adapter is not needed for static output. No per-request compute cost for static assets.
**Alternative considered.** Cloudflare Pages — Cloudflare now recommends Workers for new projects. GitHub Pages — no `_headers`, weaker header control.
**Consequences.** No bindings in a purely static build (fine). Trailing-slash behaviour depends on Workers `html_handling`; see ADR-015.

## ADR-003 Tailwind CSS v4 with Stitch tokens as `@theme` — Accepted
**Decision.** Tailwind v4 via `@tailwindcss/vite` (the officially documented Astro route). Port the Stitch `tailwind.config` tokens 1:1 into CSS `@theme` variables in `src/styles/global.css`. Light/dark implemented with CSS variables, not duplicated `light-*`/`dark-*` utility classes.
**Why.** Stitch HTML uses the Tailwind Play CDN (runtime JIT, unsuitable for production) and duplicates every colour as `light-x dark:dark-x`. Semantic variables (`bg-surface`, `text-on-surface`) halve class noise and make dark mode a single switch.
**Consequences.** Utility names differ from Stitch HTML (`bg-light-surface` → `bg-surface`). Mapping table in DESIGN.md §3.

## ADR-004 Interactive islands: React — **Closed (founder, Prompt 07)**
**Final decision:** React 19 via `@astrojs/react`; Preact not adopted (the planned spike was superseded by the founder decision). Islands only where justified: the theme toggle and mobile menu are static Astro components with ~1 KB of bundled vanilla script, because hydrating React for them would add the React client runtime (≈66 KB gzip measured) to every page. First real React islands: search/favorites (Prompt 09) and tool workspaces (Prompt 10).
*Original text kept below for history.*

### (superseded) React (approved baseline) vs Preact
*Amended by audit finding AUD-01: the Phase 0 text made Preact the default, which silently replaced a founder-approved stack item.*
**Approved baseline.** React, as proposed by the founder. Tool workspace logic is a framework-free TypeScript controller (`src/workspace/`) either way, so the UI binding stays thin and replaceable.
**Recommendation (not yet approved).** Evaluate Preact (`@astrojs/preact`) as a lower-JS alternative. The interactive surface is small (workspace, command palette, favorite/theme buttons) and CodeMirror 6 is framework-agnostic, so React's ecosystem advantage barely applies, while its runtime is a fixed JS cost on every page that hydrates an island.
**Spike (T1.6, Prompt 04/07 boundary).** Build the same minimal island (theme toggle + workspace shell) in both; record shipped JS (gzip) per page type and lab INP. Do not guess numbers. Founder chooses using the recorded data.
**Interim rule.** Prompt 03 does not install any island framework integration; static Astro components need none.
**Consequences.** Components must avoid framework-specific libraries beyond the chosen one. Static UI (header, footer, cards, docs) stays plain `.astro` with zero hydration regardless. Performance budgets in TESTING.md §6 are stated per option.

## ADR-005 Icons: Material Symbols as build-time inline SVG — Accepted (founder, Prompt 04; implementation ADR-030)
**Decision.** Do **not** use Lucide. Use Material Symbols Outlined glyphs (the set used in every approved screen), inlined as SVG at build time from a vetted package/subset. No icon web font.
**Why.** Lucide would visibly change the approved design (violates "do not redesign"). The Stitch HTML loads the Material Symbols variable font with `display=block` — a render-blocking, large font that causes invisible icons and layout shift. Inline SVG is zero-request and accessible (`aria-hidden` by default).
**Open sub-question.** Package choice and licence check (Material Symbols are Apache-2.0 per Google; verify at T1.4).

## ADR-006 Search: in-house ranker, Fuse.js deferred — Accepted (implemented Prompt 09, ADR-035; benchmarks TESTING.md §10)
**Decision.** Build-time `search-index.json` (id, name, slug, aliases, category, short description). The command palette lazy-loads it on first open and ranks with a small tested function: exact > prefix > token prefix on name, then aliases, then category, then description substring.
**Why.** With 40–500 short records, the main requirement is alias matching ("compress json" → JSON Minifier, shown in the Stitch palette), which a deterministic ranker does well. Fuse.js adds a dependency and fuzzy-score tuning for marginal typo tolerance.
**Revisit when.** Telemetry-free usability testing shows typo failures, or the catalogue exceeds ~500 records. *Typo failures were found on 2026-12-25; ADR-101 adds to this decision.*

## ADR-007 Registry split: metadata vs executable code vs content — Accepted
**Decision.** Three separate layers keyed by tool `id`:
1. `src/registry/tools/*.ts` — typed, serialisable metadata only (no engine imports).
2. `src/engines/<id>/` — pure processing code, loaded by dynamic `import()` from the tool page only.
3. `src/content/tools/<id>.md(x)` — human-written documentation (Astro content collection, schema-validated).
**Why.** Directory/category/search pages must never bundle engines; content must stay human-authored (AEO.md) and reviewable separately from code.
See ARCHITECTURE.md §4.

## ADR-008 Root-level tool and category slugs — Accepted
**Decision.** Keep the approved URLs: `/json-minifier`, `/json-tools`. One dynamic route `src/pages/[slug].astro` resolves a slug to either a tool or a category from the registry. Registry validation fails the build on any collision between tool slugs, category slugs and reserved paths (`tools`, `guides`, `about`, `privacy`, `terms`, `cookies`, `contact`, `changelog`, `request-tool`, `report-bug`, `404`, `sitemap.xml`, `robots.txt`, asset folders).

## ADR-009 JSON Minifier engine: in-house single-pass scanner — Accepted
**Decision.** No dependency. Iterative (explicit stack, no recursion) RFC 8259 scanner that validates and copies tokens verbatim while dropping insignificant whitespace. Spec in TOOLS.md §5.
**Why.** Losslessness (numbers, escapes, duplicate keys, order) is impossible with `JSON.parse`/`stringify`; the grammar is small enough to own and fuzz-test.
**Amendment (AUD-14).** Before writing the scanner, T2.1 evaluates reusing a maintained tokenizer that exposes raw token text and offsets (candidates: Microsoft `jsonc-parser` scanner, `@humanwhocodes/momoa`). Acceptance criteria for reuse: strict RFC 8259 mode (no comments/trailing commas accepted), raw number and string text available, iterative (no recursion depth limit), passes JSONTestSuite `y_`/`n_` cases, acceptable size. If no candidate meets all criteria, the in-house scanner is built. Record the evaluation result here.

T2.1 evaluation: Microsoft jsonc-parser 3.3.1 and Momoa 3.3.16 both threw RangeError when parsing 100,000 nested arrays. Their lexers expose spans but require a separate grammar validator. The iterative implementation below the existing workspace contract preserves raw slices, decodes only member names for duplicate detection and adds no runtime dependency.

## ADR-010 Worker threshold set by benchmark — Accepted
**Decision.** The engine runs on the main thread below a threshold and in a Web Worker above it. The Stitch spec's `256 KB` is a **provisional placeholder only**. T2.4 benchmarks on a documented mid-range mobile profile and sets the threshold so main-thread work stays under a 50 ms long-task budget. The value and benchmark method are recorded here.
**JSON Minifier (T2.4):** 256 KiB inline threshold. Three 4× CPU-throttled Chromium scanner runs on dense object arrays took 22–24 ms at 256 KiB for valid input and 24–30 ms for malformed input. At 1 MiB valid runs took 83–90 ms. The tool registry supplies its 1 MiB auto-process limit, 20 MiB hard limit and 30 s worker timeout. See TESTING.md for end-to-end costs.

## ADR-011 Analytics: none in-page at launch — Accepted (superseded after launch by ADR-066)
**Decision.** Launch with Google Search Console (no page script) and Cloudflare's server-side request metrics only. No GA4 at launch. Optional later: cookieless Cloudflare Web Analytics, after SECURITY.md review. GA4 only with a consent platform and an approved event schema containing no user content.
**Why.** Any in-page third-party script can read editor contents (SECURITY.md §4). Launch-time analytics value does not justify that exposure or consent complexity.

## ADR-012 Advertising: tool pages and guide articles — Accepted (founder, 2026-12-22; Prompt 25)
**Decision.** Option (b): ads on tool pages and guide articles, with honest disclosure. No other page loads an ad script. The founder first picked guides only and changed the choice the same day. Ads are not a launch prerequisite. `AdSlot` is built with a `disabled` state (renders nothing, reserves nothing) so ads can be enabled by config later.
**Question.** AdSense script runs in the page origin and can technically read any DOM content, including editors. Options:
- (a) Ads only on pages without editors (guides, directory) — lowest risk, lower revenue.
- (b) Ads on tool pages with honest disclosure ("third-party ad scripts run on this page"), no absolute privacy claim.
- (c) Run editors in a cross-origin sandboxed iframe — strongest isolation, significant complexity, must be checked against AdSense policies.
**Impact.** Determines privacy copy, CSP and revenue model.

**Timing (recommended).** Do not apply to AdSense until the site is live and has more guides. Requirements and sources: ADS_RESEARCH.md.

| Option | For | Against |
|---|---|---|
| (a) Guides only | No ad script beside an editor. Tool pages keep their CSP and privacy wording. Smallest change | Low income at first: two short guides, and most searches are expected to land on tools. The directory in the original option (a) is mostly navigation, where Google does not allow ads, so it drops out |
| (b) Tool pages | Ads where most visits are expected | Ad scripts can read JWTs, passwords and pasted data. Tool pages need a consent banner, a looser CSP and new privacy wording. Gives up the privacy promise the site is built on |
| (c) Editors in a cross-origin frame | Ads on tool pages without script access to the editor | Rework of all 39 tools (clipboard, downloads, storage, sizing, accessibility). Google's rules forbid ads inside frames, and the pages read do not say whether an ad page may frame its own editor. Needs Google's confirmation first |
| (d) Self-hosted sponsor links (new) | Plain link or image from our own origin: no third-party script, no ad cookies, no CSP change, and safe on tool pages | Sponsors must be found by hand. Links need `rel="sponsored"` and a visible label |

**Accepted trade-off.** The research recommended (a). The founder chose (b), which puts ads where most visits are expected. The cost: Google's ad script will be able to read what people type, paste or generate on those pages, including tokens and passwords. We cannot prevent that, so the site must say so and must not promise otherwise.

**Prompt 25 plan (proposed; details can change when it is built):**
- Manual ad units only, below the whole workspace (DESIGN.md §5.9) and on guide articles. No Auto ads. A build check fails if an ad script appears on any other page.
- Google's own certified consent message with three buttons, consent optimization and maximum coverage off, and a "Privacy choices" link on every page with ads. Restricted data processing for US visitors.
- The ad script loads after the workspace is ready, never receives tool input, and never refreshes when a tool runs.
- Before the first ad: the tool-page wording in SECURITY.md §6 goes live, and `/privacy`, `/about` and the tool documentation lose every statement that ads make untrue (ADS_RESEARCH.md §3).
- Tests that assert "no requests except our own" keep covering the site without ads. A second run with ads checks that no tool input appears in any request.
- Site verification through `ads.txt`, not a script.

**Still open for the founder (AGENTS.md §1a), before Prompt 25 is built:**
1. *Sensitive tools.* Recommended: no ads on JWT Decoder and Password Generator, where people handle live credentials.
2. *CSP.* Recommended: a small Worker that adds a nonce to pages with ads. It changes ADR-002 (no server code) and counts towards the Workers plan. The alternative, a permissive policy in `_headers`, removes most script-injection protection from pages that handle pasted data.
3. *Ad label.* The approved label is "Advertisement", but Google allows only "Advertisements" or "Sponsored Links".

## ADR-013 Theme handling — Accepted (default and choices superseded by ADR-064)
**Decision.** `<html class="dark">` strategy. Preference `system | light | dark` in `localStorage` key `cdt:theme`; default `system`. A tiny inline head script (CSP-hashed) applies the class before first paint. Toggle cycles light/dark (system restored via a later settings control). Theme never changes URLs.

## ADR-014 Performance targets — Accepted
**Decision.** **Release gates** (PRD): LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at p75, Lighthouse Performance ≥ 95 (no ads, documented config), SEO = 100. **Stretch targets** from the Stitch spec (LCP ≤ 1.5 s, INP ≤ 150 ms, CLS ≤ 0.05) are tracked but not release-blocking. Resolves the conflict between the PRD and Stitch spec.

## ADR-015 URL formatting: no trailing slash — Accepted (deployment behaviour verified in T1.9a)
**Decision.** Canonical URLs have no trailing slash except `/`. Astro `trailingSlash: 'never'` with `build.format: 'file'` (emits `json-minifier.html`). Workers static assets `html_handling` left at its documented default `auto-trailing-slash`, which serves `file.html` at `/file` and redirects other variants to the canonical form.
**Note (AUD-11).** Cloudflare documents these canonicalising redirects as **307** (temporary), not 301. Acceptable because every page also carries a self-referencing canonical tag and internal links never use the variant forms; T1.9a confirms behaviour on a preview deployment and the SEO checker forbids non-canonical internal links. If a permanent redirect is later required, add explicit `_redirects` rules.

## ADR-016 Paired encoder/decoder tools: one page or two — Accepted (2026-12-22)
**Conflict.** Provisional catalogue lists Base64 Encoder, Base64 Decoder, URL Encoder, URL Decoder, HTML Entity Encoder/Decoder as separate tools; approved mockups show combined "Base64 Encoder & Decoder" and "URL Encoder & Decoder"; the Stitch spec lists `/base64-decoder`.
**Planning default (until keyword research).** Separate tools sharing one engine and one template, each with distinct documentation focused on its direction (decoding errors and malformed input vs. encoding options). Each page offers a "Switch to decoder/encoder" link carrying no user input. If research shows users search the pair as one intent, merge into one canonical page and 301 the other. The combined mockup card is then a design adjustment to confirm.
**Impact.** Catalogue count (40 vs 37), slugs, content effort. Owner: founder after keyword research.
**Outcome.** The separate pages were built and the founder approved publishing them on 2026-12-22. The Prompt 26 research supports keeping the pairs. Status recorded under the founder's instruction of the same day to use the recommended option for open decisions.

## ADR-017 Counts come only from the registry — Accepted
The Stitch mockups' "217 tools / 20 categories" and badge "214 tools" are illustrative. Production renders counts computed from published registry entries. Launch will show ~40 tools / 10 categories, and the homepage "Show more"/category overflow UI must handle small counts gracefully.

## ADR-018 `/tools` without pagination below 120 tools — Accepted
The mockup shows 10 pages of tools. With ≤120 published tools, `/tools` renders the complete list on one page (crawlable, better UX, no pagination SEO edge cases); grid/list toggle and filters are client-side progressive enhancements over that list. Introduce `/tools/page/N` (self-canonical, plain `<a>` links) only above the threshold.

## ADR-019 Category slug pattern `<topic>-tools` — **Accepted (founder, Prompt 08)**
**Final category URLs** (validated unique, no collision with tools/reserved paths — registry validation + tests):
| Category | URL |
|---|---|
| JSON Tools | /json-tools |
| XML Tools | /xml-tools |
| SQL Tools | /sql-tools |
| Encoding Tools | /encoding-tools |
| HTML Tools | /html-tools |
| CSS Tools | /css-tools |
| Image Tools (added 2026-12-24, ADR-062) | /image-tools |
| Generators | /generator-tools |
| Text Tools | /text-tools |
| YAML Tools | /yaml-tools |
| Developer Utilities | /developer-tools |
Naming note: display names "Generators" and "Developer Utilities" intentionally differ from their slugs (slugs keep the `-tools` pattern). A category URL is live only while it has ≥1 published tool.

### (original proposal)
Use the Stitch spec pattern (`/json-tools`, `/xml-tools`, `/encoding-tools`, `/text-tools`, …), not mockup variants (`/encoding-decoding`, `/developer-utilities`). Launch categories: `json-tools`, `xml-tools`, `sql-tools`, `encoding-tools`, `html-tools`, `css-tools`, `generator-tools`, `text-tools`, `yaml-tools`, `developer-tools`. Founder to confirm `generator-tools` and `developer-tools` wording.

## ADR-020 Sitemap and robots generated from the registry — Accepted
Custom endpoints (`sitemap.xml.ts`, `robots.txt.ts`) instead of a sitemap integration, so inclusion follows `publicationStatus` and `indexable` exactly. `lastmod` was part of this decision until ADR-072 removed it.

## ADR-021 Test tooling — Accepted
Vitest (unit/integration), fast-check (property tests for engines; dev-only), Playwright (E2E, Chromium/Firefox/WebKit + mobile emulation), `@axe-core/playwright` (a11y), a custom built-HTML SEO/link checker script (no crawler service).

## ADR-022 Tool content format — Accepted
Per-tool content is an Astro content collection entry with a typed schema: structured fields for examples (input only — outputs and byte counts are computed at build/test time by the real engine), FAQ items, references (URL + title), plus Markdown body sections. MDX only if a section needs an interactive component.

## ADR-023 Large-input editor strategy — Confirmed (Prompt 12)
Prompt 11–12 verified dropping highlighting and input undo history above 1,000,000 UTF-16 units, omitting the output preview editor above 1 MiB (export remains available via Copy/Download), and an application-enforced 20 MiB hard input limit (`256 KiB` worker threshold, `30 s` timeout). Explicit Reset remounts both editors and disposes controller and worker, dropping main-thread `JSHeapUsedSize` from `24.95 MiB` → `4.78 MiB` in an isolated 20 MiB reset run (without guaranteeing immediate or cryptographic reclamation). Prompt 12 also added static workspace skeleton sizing (`MinifierWorkspace.astro`) and metric-matched font fallbacks + preloads (`BaseLayout.astro`/`global.css`) to hold lab CLS at `0` under Lighthouse.

Original proposal: CodeMirror 6 for both editors. Above a size threshold (benchmarked, likely in the low-MB range), disable syntax highlighting/line-wrapping features that degrade, and above a hard ceiling show a "too large to display" output panel that still offers Copy/Download of the computed result. No values assumed here; record measured thresholds.

## ADR-024 One worker entry per engine — Accepted (supersedes the "generic engine-host" design in ARCHITECTURE.md §5.4)
**Problem (AUD-06).** Vite's documented default `worker.format` is `'iife'`; IIFE worker bundles cannot load code-split chunks at runtime, so one generic worker that `import()`s engines by key would either bundle every engine or require `worker.format: 'es'`.
**Decision.** Each engine that may run off-thread has a 3-line entry `src/engines/<id>/worker.ts` calling a shared `exposeEngine(engine)` helper; the runner creates it with `new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })`. Each worker bundle contains only its engine. Revisit only if per-tool boilerplate becomes a burden.

## ADR-025 Structured data scope — Accepted
**Decision (AUD-07).** Tool pages emit `BreadcrumbList` only. `WebApplication`/`SoftwareApplication` markup is **not** emitted: Google's software-app rich result requires `aggregateRating` or `review`, which we will not fabricate, so the markup would produce Search Console errors without benefit. Home keeps `WebSite` + `Organization`; categories/directory `BreadcrumbList` (+ `CollectionPage`/`ItemList` as plain schema.org, no rich-result expectation); guides `TechArticle`. Revisit only if genuine user ratings ever exist.

## ADR-026 Counting rules — Accepted
**Decision (AUD-08).** "Total tools" = number of unique published tools. A category's count = published tools whose primary **or** secondary categories include it, so category counts may sum to more than the total; the UI never presents a sum of category counts as the total. Directory and category listings show each tool once per listing. All counts derive from registry selectors (ADR-017).

## ADR-027 No inlined CSS/JS in production HTML — Accepted (verified; adopted in ADR-029)
**Decision (AUD-18).** Set Astro `build.inlineStylesheets: 'never'` (Astro's default `'auto'` inlines small stylesheets, which would violate `style-src 'self'`). Verify in the built output that no inline `<script>`/`<style>` exist except the hashed theme-init script (SECURITY.md §7); the SEO/build checker fails on unexpected inline code.
**Verified 2026-12-23.** `astro.config.mjs` sets it, `tests/unit/astro-config.test.ts` asserts it, and `check:build` fails CI on any inline executable script or `<style>`. The hashed exception is not used: `public/theme-init.js` is an external script (ADR-033). ADR-029 adopted the setting; there is no separate founder approval on record.

## ADR-028 Timing of keyword and competitor research — Closed (overtaken by events, 2026-12-22)
**Context (AUD-04).** The founder roadmap places keyword research at Prompt 26, after all 40 tools are built (Prompts 13–18). Building the whole catalogue before validating demand risks spending most of the effort on low-value pages and locks in decisions such as ADR-016 (paired encoder/decoder pages).
**Recommendation.** Run a lightweight research pass (no paid tools required to start: Search Console is unavailable pre-launch, so use keyword tools' free tiers and SERP inspection) in parallel with Prompts 10–12, before Prompt 13, to order Prompts 13–18 and decide ADR-016. Prompt 26 remains the ongoing expansion step.
**Impact if not adopted.** Catalogue order stays as provisional; ADR-016 defaults apply.
**Update 2026-12-22 (Prompt 26).** The catalogue was built before this research. A first pass is now in `docs/SEO_RESEARCH.md` and supports keeping the ADR-016 page pairs. New tools remain a founder decision.
**Outcome.** The recommendation was not followed, so there is nothing left to decide. The research continues under Prompt 26 (volumes and KD are still missing).

## ADR-029 Toolchain versions and repository setup (Prompt 03) — Accepted
**Founder decisions applied:** private repository, proprietary code (`UNLICENSED`), no remote. *(Public on GitHub since 2026-12-23, still proprietary.)*
**Repository.** Separate local Git repo initialised in `CodeDataTools/` (branch `main`) because the enclosing `Config Manager/` folder is an unrelated repository containing other projects and data files. Nothing committed or pushed.
**Installed (exact pins, `pnpm-lock.yaml`), 2026-12-15:**
| Package | Version | Kind | Note |
|---|---|---|---|
| astro | 7.5.1 | runtime | Requires Node ≥ 22.23.4; bundles Vite 8 |
| tailwindcss / @tailwindcss/vite | 4.3.5 | runtime (build) | Official Vite-plugin route |
| typescript | 6.0.3 | dev | **Not 7.x**: typescript-eslint requires `<6.1.0` and @astrojs/check `^5 || ^6` |
| @astrojs/check | 0.9.12 | dev | |
| eslint / @eslint/js | 10.17.0 / 10.0.1 | dev | Flat config via `eslint/config` `defineConfig` |
| typescript-eslint | 8.75.0 | dev | 8.76.0 rejected by pnpm's minimum-release-age policy; older release pinned instead of adding policy exclusions |
| eslint-plugin-astro | 3.2.3 | dev | Declares Node ^22.22.3 \|\| ^24.16.0 (engine warning on 24.14) |
| globals | 17.15.0 | dev | |
| prettier / prettier-plugin-astro | 3.10.3 / 1.1.2 | dev | |
| vitest | 5.1.2 | dev | |
| wrangler | 4.173.1 | dev | Local `wrangler dev` / `--dry-run` only |
| pnpm | 12.29.0 | tool | Via Corepack; `allowBuilds` limited to `esbuild`, `workerd` |
**Deferred:** React/Preact (ADR-004), CodeMirror, Playwright, axe, fast-check, Lighthouse CI, `eslint-plugin-jsx-a11y` (6.10.2 does not support ESLint 10; reconsider with islands in Prompt 07), Fuse.js, all processing libraries.
**Config.** `tsconfig` extends `astro/tsconfigs/strictest`; Astro `output: 'static'`, `site: 'https://codedatatools.com'`, `trailingSlash: 'never'`, `build.format: 'file'`, `build.inlineStylesheets: 'never'` (ADR-027) — guarded by a unit test. `public/.assetsignore` intentionally not created (open check, RISKS.md T16).

## ADR-030 Design-system implementation (Prompt 04) — Accepted
- **ADR-005 resolved (founder):** Material Symbols, vendored. 38 outlined icons from `@material-symbols/svg-400@0.51.0` (Apache-2.0) extracted by `scripts/vendor-icons.mjs` into `src/icons/material-symbols.ts` (path data) + licence file. **Not a dependency.** Rendered as inline SVG by `Icon.astro`.
- **Theme tokens:** each colour defined once with CSS `light-dark()`; scheme comes from `color-scheme` (system default with no JavaScript; `.light`/`.dark` class overrides on `<html>` in Prompt 07). Avoids duplicated light/dark blocks and keeps CSP strict (no inline theme script required for system preference). Components use semantic utilities (`bg-surface`), never `dark:` variants. Browser requirement: `light-dark()` support (current evergreen browsers; older browsers fall back to no colour → mitigated in RISKS T21).
- **Fonts:** Inter and JetBrains Mono variable WOFF2 (Latin subset, OFL-1.1) self-hosted from `@fontsource-variable/*` tarballs (copied, not installed).
- **Contrast corrections (founder-approved):** see DESIGN.md §6.1 table "Prompt 04 corrections".
- **Logo:** inline SVG in `BrandLogo.astro` (fills via CSS classes so it follows the theme); static symbol files for favicons. All geometry generated verbatim from the original by `scripts/build-brand-assets.mjs`.
- **Type checking:** `pnpm check` = `astro check` only. Plain `tsc --noEmit` cannot resolve `.astro` imports; `astro check` type-checks `.ts` files as well (verified: it reported errors in test files). Supersedes the `tsc` part of TESTING.md §3.
- **Build output gate:** `scripts/check-build.mjs` (`pnpm check:build`, in CI) fails on dev pages in `dist/`, inline `<script>`/`<style>`/`style=""`, external resources and Google Fonts references.

## ADR-031 Registry implementation (Prompt 05) — Accepted
- **No schema library.** Types are plain TypeScript (`satisfies ToolDefinition` in each tool file) plus a small runtime validator for values TypeScript cannot guarantee (status/privacy literals from untyped edits, references, URL space). Zod or similar would duplicate the types for no current benefit; revisit if registry data ever comes from JSON/CMS.
- **One file per tool, auto-discovered** with `import.meta.glob('./tools/*.ts', { eager: true })`; the file name must equal the tool id (checked at load). Adding a tool never edits shared code.
- **Drafts carry no fabricated data:** no `engine`, `seo`, `references` or dates until they exist. All 40 catalogue tools are `draft`.
- **Unified `[slug]` route** with `buildSlugRoutes()`; validation is called from `getStaticPaths` so `astro build` fails on invalid configuration (verified by a temporary publish experiment: six specific errors, exit 1).
- **Reserved URL space** = `BASE_RESERVED` + every top-level file in `src/pages/` and `public/` (computed, so new static pages are protected automatically).
- **Deviation:** `/tools` page exists now as a minimal noindex template with an empty state (needed to prove directory counts); final design in Prompt 08.
- **Founder decisions applied (Prompt 05):** symbol + live-text wordmark retained, lockup deferred (D15); original logo and its C2PA metadata preserved, derivatives documented in `design/brand-assets/DERIVATIVES.md` (D16 resolved: derivatives do not copy the manifest); dark `primary-hover #93C5FD` approved (D12); 100 px mobile ad slot approved provisionally; `light-dark()` fallback added (T21).

## ADR-032 SEO/AEO infrastructure (Prompt 06) — Accepted
- **Safe-by-default environment:** builds are preview (noindex everywhere, `X-Robots-Tag`, empty sitemap) unless `PUBLIC_SITE_ENV=production`.
- **Preview indexing prevention corrected:** robots.txt never `Disallow: /` (Google can't read `noindex` on blocked URLs). Supersedes DEPLOYMENT/SEO text that prescribed `Disallow` for previews.
- **Indexable = production ∧ TEMPLATE_READY[type] ∧ content ready.** Minimal templates stay noindex even if a tool is published. One page manifest (`src/seo/site-pages.ts`) feeds both page heads and the sitemap.
- **Functional readiness ≠ file existence:** a published tool also needs (a) engine `*.test.ts` acceptance tests (registry validation), (b) content with `review.status: approved`, named reviewer and date, (c) no placeholder markers — the last two enforced at build time. Human review against the TOOLS.md §6 card and per-tool E2E (Prompt 07+) remain the real quality gate; automation only blocks obvious non-readiness.
- **Structured data:** BreadcrumbList (tools, categories, directory, guides), WebSite + Organization (home: name/url/logo only), CollectionPage/ItemList, TechArticle (guides, author = organisation). No SoftwareApplication (ADR-025), no SearchAction, no FAQPage/HowTo.
- **JSON-LD + CSP:** emitted as a non-executable `application/ld+json` data block via the single allowed `set:html` (`JsonLd.astro`, ESLint exception scoped to that file); CSP unchanged.
- **Redirects:** `_redirects` generated at build from published tools' `previousSlugs` (301), validated for conflicts, live sources, missing destinations, chains, loops.
- **No new dependencies:** Astro content collections + `astro/zod`; regex-based checker over our own HTML. YAML dates are normalised (unquoted dates parse as Date objects).
- **Deferred:** OG image (D15), `/guides` and legal/about page designs, Search Console (Prompt 24), `llms.txt` (not required).

## ADR-033 Global layout & theme (Prompt 07) — Accepted ("System" theme superseded by ADR-064)
- **Theme before first paint without weakening CSP:** `public/theme-init.js` (≈0.5 KB gzip) loaded synchronously from `<head>` (allowed by `script-src 'self'`; no hash, no `unsafe-inline`). "System" = no class; CSS `light-dark()` follows OS changes live without JS. Explicit choices add `.light`/`.dark`.
- **No inlined scripts:** Vite `build.assetsInlineLimit: 0` — Astro otherwise inlined the small header scripts as `<script type="module">`, which violates CSP (caught by `check:build`).
- **Progressive enhancement:** without JS the mobile nav is visible and the toggle/menu button are hidden (`html.js` set by theme-init).
- **Navigation shows only working destinations** (registry-driven): today "All Tools" (+ "Guides" once published). Search, Favorites, Recently Used, Categories overview and legal links appear when their prompts ship them.
- **Dependencies added:** react 19.3.1, react-dom 19.3.1, @astrojs/react 7.1.10; dev: @types/react 19.3.3 (19.3.4 rejected by pnpm minimum-release-age policy — older pinned, no bypass), @types/react-dom 19.3.0, @playwright/test 1.66.0, @axe-core/playwright 4.14.1, eslint-plugin-react-hooks 7.1.1, eslint-plugin-jsx-a11y-x 0.2.1 (ESLint-10-compatible fork; `eslint-plugin-jsx-a11y` 6.10.2 still lacks ESLint 10 support).

## ADR-034 Discovery pages (Prompt 08) — Accepted
- Homepage, `/tools` and category pages are final templates (`HomeView`, `DirectoryView`, `CategoryView` + ToolCard/ToolGrid/CategoryTile/CategoryGrid/GuideList/EmptyState), static Astro only — zero hydration.
- **Indexability:** TEMPLATE_READY home/directory/category = true, but home and `/tools` also require ≥1 published tool; categories exist only with published members. Verified: empty catalogue → noindex, empty sitemap; one published fixture tool → /, /tools, /json-tools indexable and in the sitemap; the tool page stays noindex until its workspace template ships.
- **No fabricated popularity:** "Featured" = editorial registry flag; nothing is labelled popular; no illustrative counts (217/20).
- **/tools:** grouped by primary category (each tool once), alphabetical within groups, jump list of category anchors (works without JS). Filter/sort/favorites/view-toggle controls are deferred to Prompt 09 rather than shipped non-functional.
- **Registry additions:** `icon` on every tool and category (Material Symbols, monochrome), `intro` on categories (factual, 1–2 sentences).
- **Dev-only fixture catalogue:** `src/dev/fixture-registry.ts` (all 40 tools as published) used only by `/dev/preview/*` (no production paths) and tests; a unit test forbids imports from non-dev code. Suite: `pnpm test:e2e:fixtures` (astro dev).
- **React chunk:** the dev showcase island was removed (React proven by a server-render unit test instead). `@astrojs/react` still emits its client entry (≈68 KB gzip) on every build; no page references it and there is no simple supported switch to suppress it, so no workaround was added (RISKS T27).
- **Tagline** "Less interface. More utility." placed in the footer brand column (the approved homepage mockup has no slot for it; recorded design addition).

## ADR-035 Search, favorites, recently used (Prompt 09) — Accepted
- **No React for these features.** The palette, directory controls, favorites and history are plain TypeScript over static HTML (DOM built with createElement/textContent only). React's client runtime (≈68 KB gzip) would cost ~10× the whole feature set; React remains the choice for tool workspaces (Prompt 10).
- **Search engine:** `src/lib/search.ts`, deterministic tiers (100 exact name · 90 name prefix · 80 exact alias · 75 alias prefix · 70 all terms prefix name words · 60 all terms prefix alias words · 40 name + category words · 30 anywhere incl. description); multi-term AND; NFKD/diacritic/punctuation normalisation; ties: featured tools (since 2026-12-25), shorter name, then alphabetical. No typo tolerance or Fuse.js — measured p95 ≤ 3.5 ms at 500 tools (TESTING.md §10), no failure case requiring fuzziness found.
- **Index:** `/search-index.json` built from published metadata only (id, name, path, short description, aliases, category names, icon + used icon paths); `X-Robots-Tag: noindex`; fetched lazily on first palette open (or on the homepage only when stored favorites/history exist).
- **Palette:** native `<dialog>` + `showModal()` (inert background, Escape), combobox/listbox with aria-activedescendant, polite result-count announcements, focus returned to the opener; Ctrl/⌘+K ignored during IME composition and inside textareas/contenteditable/[data-editor]. Triggers are links to /tools (no-JS fallback).
- **Storage schema (v1, IDs only):** `cdt:favorites {v:1,ids}` ≤100 · `cdt:recent {v:1,items:[{id,t}]}` ≤10, most recent first · `cdt:directory {v:1,view}`. Corrupt/foreign data → empty; quota/disabled storage → no throw; every display filters by currently published IDs. Cross-tab sync via the `storage` event; same-tab via `cdt:prefs-changed`.
- **Recently used** is recorded only by real tool-page visits (`RecordVisit`), never inferred or seeded.
- **Directory:** grouped-by-category remains default; filter/category/sort(A–Z, Z–A)/favorites-only/grid-list operate on the static list; no URL parameters (no indexable variants).
- **Mobile homepage:** 6 featured cards visible + "View all N tools" link; remaining cards stay in the HTML (hidden < md) for content parity.
- **SEO checker fix:** `_headers` production rule now inspects only the site-wide `/*` block (path-specific noindex for the JSON index is legitimate).

## ADR-036 Workspace architecture and CSP-safe mounting (Prompt 10) — Accepted
- **Mounting:** Astro `client:*` islands emit an inline bootstrap <script> and <style>, which `script-src 'self'` / `style-src 'self'` block (verified: 3 CSP violations in the fixture build). Workspaces are therefore mounted by an external bundled script (`src/islands/workspace/mount.ts` → `createRoot`) into a static placeholder. CSP is unchanged.
- **CodeMirror styles:** style-mod uses constructable stylesheets only for ShadowRoot roots (document roots get a blocked <style>). Each editor mounts inside an open shadow root; `--cdt-*` custom properties inherit, so themes need no reconfiguration (only `EditorView.darkTheme` is synced). Verified: zero `securitypolicyviolation` events under production headers.
- **State model:** framework-free controller (`src/workspace/controller.ts`) read by `useSyncExternalStore`. Status: empty · dirty · processing · success · invalid · cancelled · failed. Input revision vs output revision: output is *stale* when they differ; copy/download require `status==='success'` and not stale. Auto-processing is debounced (300 ms) and pauses above the soft limit.
- **Worker protocol (ADR-024):** one worker entry per engine calling `exposeEngine`. `{type:'run',runId,input,options}` → `{type:'result'|'error'|'progress',runId,…}`. Runner keeps one active run; a new run, cancel, timeout or crash terminates the worker (engines are synchronous), responses with another runId or from a dropped worker are ignored, malformed responses fail the run.
- **Limits (PROVISIONAL until Prompt 11 benchmarks):** hard 20 MiB, soft 1 MiB, worker threshold 256 KiB, timeout 30 s, debounce 300 ms, highlight cap 1,000,000 chars.
- **Programmatic edits** (Sample, Clear, applying a fix) use `isolateHistory('full')` so Undo reverts exactly that action (found by E2E).
- **Fixtures:** `/dev/workspace` is injected only for `astro dev` or `PUBLIC_CDT_FIXTURES=1` builds (`integrations/fixture-routes.mjs`); `pnpm test:e2e:workspace` builds to `dist-fixtures` and serves it with the production `_headers`. `check:build` fails if fixture code ships or if a non-published-tool page can reach an editor chunk.

---

### Sources consulted (2026-12-15)
- Cloudflare Workers — Astro framework guide: https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/
- Cloudflare Workers — Static Assets & SSG/404 routing: https://developers.cloudflare.com/workers/static-assets/ , https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/
- Cloudflare Workers — Static assets configuration/bindings: https://developers.cloudflare.com/workers/static-assets/binding/
- Tailwind CSS — Install with Astro: https://tailwindcss.com/docs/installation/framework-guides/astro
- Astro — Styles and CSS: https://docs.astro.build/en/guides/styling/
- Cloudflare Workers — HTML handling: https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/ (audit)
- Google Search Central — Software App structured data: https://developers.google.com/search/docs/appearance/structured-data/software-app (audit)
- Google — Build and submit a sitemap (lastmod accuracy; priority/changefreq ignored): https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap (Prompt 06)
- Google — Block search indexing with noindex (must not be blocked by robots.txt): https://developers.google.com/search/docs/crawling-indexing/block-indexing (Prompt 06)
- Google — Breadcrumb structured data (≥2 items; last item may omit `item`): https://developers.google.com/search/docs/appearance/structured-data/breadcrumb (Prompt 06)
- Google — Site names (WebSite structured data on the home page): https://developers.google.com/search/docs/appearance/site-names (Prompt 06)
- Vite — Worker options (`worker.format` default `'iife'`): https://v4.vite.dev/config/worker-options (audit; confirm against current Vite docs at Prompt 10)

## ADR-037 JSON Minifier workspace defaults — Accepted (founder, Prompt 11)

D4 and M6 use manual processing on first use. Persist only explicit auto-process choices. The input starts unwrapped, output wrapped and line numbers visible. Preserve Unicode and escape spelling with strict validation always active. Content review and publication require separate approval.

## ADR-038 Shared transform host, JSON scanner & Formatter limits — Accepted (Prompt 13)

- **Shared transform mounting:** `[slug].astro` uses `WorkspaceHost.astro` + `workspaceLoaders` (`src/islands/workspace/registry.ts` dynamic imports) and `ToolLayout.astro` wires `initShareButton` (`src/lib/share.ts`) so each `transform` tool isolates its worker and island chunk without copying Astro mount files.
- **Shared JSON scanner (`src/engines/json-shared/scan.ts`):** Both `json-minify` and `json-format` share one iterative RFC 8259 scanner.
- **Distinct Formatter resource limits:** Because formatting expands compact or nested JSON (up to quadratic indent growth), JSON Formatter enforces a `10 MiB` input limit, `512 KiB` soft/preview limit, `128 KiB` worker threshold, `2,500`-level nesting cap (`INPUT_TOO_DEEP`), and a pre-allocation `20 MiB` formatted-output cap (`OUTPUT_TOO_LARGE`).
- **Accessibility & CLS fixes:** `CodeEditor.tsx` sets `tabindex="0"` on `.cm-content` so horizontal-overflow `.cm-scroller` passes WCAG `scrollable-region-focusable`; `ToolWorkspace.tsx` defaults `var(--cdt-split, 50%)` to eliminate first-paint vertical snapping on desktop.

## ADR-039 Lossless JSON AST, zero-dependency Prompt 13 serializers & extended workspace modes — Accepted (Prompt 13A–13E)

- **Shared iterative AST (`src/engines/json-shared/ast.ts`) & location (`location.ts`):** Converters, Viewer, Diff, and TypeScript inference use one iterative lossless RFC 8259 parser instead of `JSON.parse()` so arbitrary-precision numbers, raw decimal spelling, duplicate object keys, and exact key order remain intact without stack recursion overflow.
- **Zero-dependency evaluation (`yaml`, `jsonrepair`):** Evaluated vs. in-house lossless implementations (AGENTS R3, TOOLS §1 Rule 6). For JSON → YAML (`json-to-yaml`), an in-house YAML 1.2 block emitter directly over `JsonAstNode` preserves raw numbers/key order, quotes YAML 1.1/1.2 ambiguous strings, emits zero unsafe `!!` tags, and costs `2.78 KiB` gzip (+ worker) instead of pulling the `yaml` package (~50 KiB) before YAML parsing is needed in Prompt 18. For JSON Repair (`json-repair`), a deterministic conservative character scanner fixes only well-defined near-JSON constructs, refuses missing values/ambiguous tokens, lists every edit line by line, and revalidates 100% of candidate output with strict `scanJson`.
- **Workspace extensions (`ToolWorkspace.tsx` & specialized islands):** Added `outputMode?: 'editor' | 'report'`, `outputLanguage?: 'json' | 'plain'`, generic uploaded extension suffixes (`downloadUploadedSuffix`), and `info` diagnostic change banners (`Line X, col Y` jump buttons) so Validator, CSV, YAML, XML, TypeScript, and Repair reuse `ToolWorkspace`. `JsonViewer.tsx` (`tree`, WAI-ARIA tree with 500-row bounded rendering) and `JsonDiff.tsx` (`compare`, dual CodeMirror editors with serialized worker comparison) ship as dedicated islands reusing `CodeEditor`, `parts.tsx`, and `createRunner` with zero changes to `src/workspace/`.

## ADR-040 Zero-dependency iterative XML parser, dialect-aware SQL tokenizer & CodeMirror stream languages — Accepted (founder, 2026-12-22; Prompt 14A)

**Context (`AGENTS R3`, `TOOLS.md §1 Rule 6`, `SECURITY.md §3`).** Prompt 14 implements four XML utilities (`xml-formatter`, `xml-minifier`, `xml-validator`, `xml-to-json`) and two SQL utilities (`sql-formatter`, `sql-minifier`). `TOOLS.md §3` listed external runtime candidates (`saxes`, `fast-xml-parser`, `sql-formatter`), while `§1 Rule 6` specifies candidates require R3 evaluation and explicit founder authorization before adoption.

**Options evaluated:**
1. *XML (`saxes` ~15 KiB gzip, ISC / `fast-xml-parser` ~30+ KiB gzip, MIT vs. in-house iterative XML 1.0 parser):* `DOMParser` is unavailable in Web Workers and does not disable entity expansion cleanly across engines. External runtime packages require founder approval before `pnpm add`. An in-house iterative XML 1.0 Fifth Edition parser (`src/engines/xml-shared/parser.ts`, ~4–5 KiB gzip) runs purely in Web Workers, tracks 1-based line + code-point column + UTF-16 offsets, disables external entity retrieval and custom DTD entity expansion by construction (`SECURITY.md §3`), preserves namespaces/CDATA/comments/PIs/mixed content/`xml:space="preserve"`, and uses the already-pinned dev oracle `sax@1.6.1` (`BlueOak-1.0.0`, strict mode) for independent correctness tests.
2. *SQL (`sql-formatter` ~50+ KiB gzip, MIT vs. in-house dialect-aware tokenizer/emitter):* Grammar-based formatters reject dialect constructs (`CREATE FUNCTION` dollar-quoted bodies, custom optimizer hints, partial snippets) and add large runtime bundles needing founder approval. An in-house state-machine lexer supporting `standard`, `postgresql`, and `mysql` dialects preserves verbatim literals, Postgres `$tag$` dollar quotes, dialect quotes/escapes, placeholders (`?`, `$n`, `:name`, `@var`), `/*+ ... */` hints, and MySQL `/*!... */` executable comments (~3–4 KiB gzip), enforces a non-whitespace token-preservation invariant before returning output, and clearly distinguishes formatting from SQL syntax validation/execution.
3. *Editor highlighting (`@codemirror/lang-xml` + `@codemirror/lang-sql` vs. `@codemirror/language` `StreamLanguage`):* `@codemirror/language` (`6.13.1`) is already in runtime `dependencies` and exports `StreamLanguage`. Lightweight CSP-safe stream tokenizers in `src/islands/workspace/editor-languages.ts` highlight XML and SQL inside the existing shadow-root `CodeEditor` using existing palette CSS variables (`--cdt-hl-*`), adding 0 new dependencies and degrading cleanly above `highlightMaxChars`.

**Decision & authorization boundary:** Implement in-house pure TypeScript XML and SQL engines plus `@codemirror/language` `StreamLanguage` definitions with **zero new runtime or dev dependencies**, remaining strictly inside existing founder-approved dependency scope until explicit founder review in PR.

**Addition (2026-12-23, founder request): SQL Server dialect.** Both SQL tools accept `tsql`, still in-house.
- `GO` alone on a line is its own token and always gets its own line, because on a shared line SQL Server reads it as a column alias. sqlcmd commands (`:setvar`, `:r`) are not supported.
- Only reserved T-SQL keywords, and a few other words where the context leaves no doubt, change case. SQL Server databases can be case-sensitive, so changing a word that may be a column name could break the query.
- Line starts and `BEGIN … END` indentation come from `src/engines/sql-shared/tsql.ts`. The output of the other dialects is unchanged.
- Editor highlighting can follow an option (`languageForOptions` in `WorkspaceConfig`), because `#` starts a comment in MySQL and a temporary table name in SQL Server.

## ADR-041 Prompt 16 HTML & CSS formatter/minifier dependency evaluation — Accepted (founder, 2026-12-22; Prompt 16)

**Context (`AGENTS R3`, `TOOLS.md §3 & §6`, Prompt 16B–16D).** Adopting any external runtime package requires explicit founder sign-off. We evaluated existing candidates on disk and npm against size, worker compatibility, spec fidelity, and security before implementing HTML Formatter, CSS Formatter, and CSS Minifier:

1. **Prettier standalone HTML & CSS (`prettier@3.10.3`, MIT, currently `devDependencies` only):**
   - *Measured on-disk sizes in `node_modules/prettier/`:* `standalone.mjs` `82.9 KiB` raw / `27.4 KiB` gzip + `plugins/html.mjs` `168.5 KiB` raw / `50.9 KiB` gzip = **`78.3 KiB` gzip** (`251.4 KiB` raw) for HTML; `standalone.mjs` + `plugins/postcss.mjs` (`160.9 KiB` raw / `46.9 KiB` gzip) = **`74.3 KiB` gzip** (`243.8 KiB` raw) for CSS. Both are pure JS/ESM Web Worker-compatible and DOM-free (`angular-html-parser` / PostCSS value parser).
   - *Trade-off & authorization:* Promoting `prettier` to runtime `dependencies` adds ~74–78 KiB gzip per route and requires explicit founder approval under `AGENTS R3`.
   - *In-house alternative shipped (`16B`–`16C`):* Pure TypeScript HTML5 tokenizer/formatter (`~3–5 KiB` gzip) and CSS tokenizer/formatter (`~3 KiB` gzip) handling indentation (`2`/`4`/`tab`), HTML wrap-width attribute wrapping, void elements, `<pre>`/`<textarea>`/`<script>`/`<style>` preservation, CSS comments/`@media`/`@supports`/`@layer`/custom properties/cascade order preservation, and strict idempotence with **0 new runtime dependencies**. (Installed dev `prettier` remains unused at runtime and serves solely as a dev/lint oracle.)

2. **CSS Minifier — `csso` vs. `lightningcss-wasm` vs. in-house safe minifier:**
   - *`csso` (`5.0.5`, MIT, pure JS + `css-tree`):* Bundled browser footprint ~40–50 KiB gzip; AST structural optimizer runs synchronously in Web Workers, but `5.0.x` lags newer CSS Nesting / relative colors / `@scope` grammar and requires runtime dependency approval.
   - *`lightningcss-wasm` (Apache-2.0, Rust WASM):* Excellent modern CSS coverage and native speed on huge files, but adds ~300–500 KiB gzip `.wasm` payload + async `initWasm()` initialization, exceeding mobile/tool JS+WASM budgets and requiring runtime dependency approval.
   - *In-house safe CSS minifier shipped (`16C`):* `~3–4 KiB` gzip, zero runtime dependencies. Default `restructure: false` strips only non-bang comments (`/*! ... */` always kept) and insignificant whitespace while preserving `--custom-properties`, exact `calc()` math spacing, strings, `url(...)`, and rule/declaration cascade order verbatim. Optional conservative structural compaction (`restructure: true`) drops empty rulesets and redundant trailing semicolons before `}` without reordering rules across cascade boundaries, and validates brace/paren/string balance. Founder may still authorize `csso` or `lightningcss-wasm` later if full AST restructuring (selector merging / property shorthand collapsing) is desired.

**Decision & authorization boundary:** Keep zero unapproved runtime dependencies in `package.json`; use lazy-loaded in-house HTML/CSS engines + `@codemirror/language` `StreamLanguage` definitions, and surface `Prettier standalone`, `csso`, and `lightningcss-wasm` trade-offs above for founder approval.

## ADR-042 HTML Minifier deferral (`RISKS.md D13`) — Accepted (founder, 2026-12-22; Prompt 16D)

**Context (`RISKS.md D13 & T7`, `TOOLS.md §3`).** Evaluated candidates for browser-local HTML minification:
- **`html-minifier-terser` (MIT):** Unpacks to ~2–3 MiB across Node-oriented transitive deps (`clean-css`, `terser`, `commander`, `entities`), has no native browser bundle profile, and requires Node core polyfills inside Web Workers.
- **`htmlnano` / PostHTML ecosystem:** Composes multiple heavy Node-oriented plugins (`cssnano`, `terser`, `svgo`), unsuitable for lean client worker bundles.
- **`@minify-html/wasm` (MIT):** Rust WASM asset requiring async WASM binary loading and new unapproved runtime dependency approval.
- **In-house heuristic HTML minifier:** Unacceptable silent correctness risk (`RISKS.md T7`): inline element whitespace sensitivity (`display: inline`/`inline-flex` vs grid/flex), optional HTML5 omitted closing tags, conditional IE/CMS comments, and embedded JS/CSS context rules cannot be minified safely via regex or naive token compaction.

**Decision:** **Defer `html-minifier`** for Prompt 16 under `RISKS.md D13`. Retain `src/registry/tools/html-minifier.ts` as an unimplemented `draft` (per Prompt 13 no-unapproved-removal rule; `src/layout/dev-discovery.ts` automatically excludes incomplete drafts from `pnpm dev` and `dist/`), reducing the active non-deferred catalogue target to **39 non-deferred tools** (`38` excluding `json-repair` if counted per `D13`; **28 implemented** after Prompt 16) until founder approves either deferral removal or a browser-safe WASM dependency.

## ADR-043 Prompt 17 workspace templates & UUID v7 in-house RFC 9562 implementation — Accepted (founder, 2026-12-22; Prompt 17A–17C)

**Context (`AGENTS R3`, `TOOLS.md §2 & §6`).** Prompt 17 introduces `generate` (3 tools), `stats` (1 tool), and `compare` reuse for Text Diff, plus resolves whether UUID v7 uses a tested npm dependency (`uuid`) vs in-house implementation:
1. **`generate` (`GenerateWorkspace.tsx`):** Built dedicated options-first UI (zero input editor, single-row & bulk Copy/Download, live pool entropy display, zero `localStorage` persistence on generator outputs/inputs).
2. **`stats` (`StatsWorkspace.tsx`) vs `transform` for Word Counter:** Chose dedicated `StatsWorkspace.tsx` matching `word-counter.ts`'s `template: 'stats'` contract rather than forcing 8 metrics into a `transform` text pane. Renders a single input `CodeEditor` alongside a semantic `<dl>` metrics grid, assumption banner (`Intl.Segmenter` + `200 WPM`), worker runner (`128 KiB` threshold / `10 MiB` cap), and Copy summary / Download JSON.
3. **`compare` (`CompareEditors.tsx`):** Inspected `JsonDiff.tsx` & `src/engines/json-diff/index.ts`. JSON Diff compares lossless ASTs structurally (key order & index pairing) and contains zero reusable sequence/LCS diff code, whereas its two-editor UI is cleanly reusable. Extracted `CompareEditors.tsx` shared by both `JsonDiff.tsx` and `TextDiff.tsx`, with `TextDiff.tsx` rendering escaped text diffs side-by-side at `>= lg` and unified below `lg`.
4. **UUID v7 (`crypto.randomUUID` v4 default + in-house RFC 9562 v7):** Chose in-house RFC 9562 §5.7 UUID v7 (`~45` lines, 48-bit Unix ms + version `0x7` + monotonic 12-bit batch counter `rand_a` + variant `0b10` + 62-bit `crypto.getRandomValues` `rand_b`) instead of adding `uuid@11.x` as a new unapproved runtime dependency, tested for version/variant bits and strict monotonic batch sorting at constant millisecond clocks (`0` new runtime deps).

## ADR-044 Text Diff dependency evaluation: `diff` (`jsdiff`) vs. in-house linear-space Myers — Accepted (founder, 2026-12-22; Prompt 17D)

**Context (`AGENTS R3`, `TOOLS.md §6`, Prompt 17D).** Prompt 17D specifies evaluating `diff` (`jsdiff`) against an in-house Myers/LCS engine (after confirming `src/engines/json-diff/index.ts` has no reusable sequence-diff code).
- **Candidate `diff@9.0.0` (BSD-3-Clause, `diff.min.js`: `36.29 KiB` raw / `9.74 KiB` gzip, transitive on-disk via Vitest):** Battle-tested line/word/character diffs (`diffLines`, `diffWordsWithSpace`, `diffChars`, `maxEditLength`, pure JS, zero DOM). However, promoting `diff` to runtime `dependencies` requires explicit founder authorization under `AGENTS R3`, and its word tokenizer uses fixed ASCII/punctuation regexes rather than `Intl.Segmenter`.
- **In-house linear-space Myers `O((N+M)D)` (`src/engines/text-diff/index.ts`, `~3 KiB` gzip, 0 new runtime deps):** Uses iterative stack + linear-space `Int32Array` forward/backward middle-snake search with common prefix/suffix trimming, `Intl.Segmenter('und')` word & grapheme tokenization, `ignoreWhitespace` / `ignoreCase` normalization, combined `2 MiB` hard cap, `25,000` line/word / `12,000` char-per-side caps, and a hard `4,000`-edit-step bound (`DIFF_EDIT_LIMIT_EXCEEDED`). Verified mathematically by left/right lossless sequence reconstruction unit tests.

**Decision & authorization boundary:** Ship the in-house linear-space Myers engine with zero new runtime dependencies (`package.json` unchanged). The founder can still authorize adopting `diff@9.0.0` later if unified patch creation/application or larger edit-distance handling beyond 4,000 steps is needed.

## ADR-045 YAML parser decision: promoting `yaml@2.9.1` vs. in-house Core Schema CST parser — Accepted (founder, 2026-12-22; Prompt 18A)

**Context (`AGENTS R3`, `TOOLS.md §3 & §6`, `SECURITY.md §3`, Prompt 18A).** `yaml@2.9.1` (`ISC` license) is already listed in `package.json` `devDependencies` (not runtime `dependencies`). Its browser ESM distribution (`node_modules/yaml/browser/dist/`) measures `273.71 KiB` raw / `78.69 KiB` gzipped across 73 modules. Promoting any package into runtime `dependencies` requires founder sign-off under `AGENTS R3`.
- **Option A — Promote `yaml@2.9.1` to runtime `dependencies`:** Comprehensive YAML 1.2 compliance (`parseAllDocuments`, `{ schema: 'core', maxAliasCount }`), at the cost of promoting a ~78.7 KiB gzipped runtime dependency needing founder R3 approval.
- **Option B — In-house YAML 1.2 Core Schema CST parser & serializer (`src/engines/yaml-shared/`):** ~`7–9 KiB` gzipped, zero runtime dependency changes, supports `#` comments, `---`/`...` multi-doc streams, block/flow collections, literal/folded/quoted scalars, `&` anchors, `*` aliases + `<<:` merge keys, Core Schema only (no YAML 1.1 `yes`/`no` boolean coercion, custom/unsafe tags rejected), prototype-safe object emission (`__proto__`), non-string key coercion warnings, exact line/col errors, and strict security bounds (`2 MiB` hard, `250` depth, `100,000` CST nodes, `100` alias-expansion / `200,000` expanded-node caps).

**Decision & authorization boundary:** Ship Option B (in-house YAML 1.2 Core Schema parser) keeping zero unapproved runtime dependencies in `package.json`, while keeping `yaml@2.9.1` in `devDependencies` as the independent unit-test spec oracle. Surface Option A cleanly here for founder review should full CST preservation on exotic flow/explicit-key edge cases later justify promoting `yaml@2.9.1`.

**Update 2026-12-23 (engine fixes).** Formatting could write invalid YAML (4-space lists of mappings), drop comments and drop anchors on list items. `src/engines/yaml-shared/roundtrip.test.ts` now compares the data before and after formatting with `yaml@2.9.1`, for hand-written cases and 1,500 generated documents. YAML to JSON shares the parser, so folded (`>`) strings now follow the specification there too.

## ADR-046 Cron Expression Parser: external cron libraries vs. in-house 5-field POSIX parser — Accepted (founder, 2026-12-22; Prompt 18C)

**Context (`AGENTS R3`, `TOOLS.md §6`, Prompt 18C).** External packages (`cron-parser`, `croner`, `cronstrue`) add ~15–150 KiB gzipped runtime payloads (especially with IANA timezone helpers) and require founder authorization under `AGENTS R3`. Meanwhile browser-native `Intl.DateTimeFormat` already ships full IANA timezone + DST tables cleanly.
- **Decision & scope:** Ship an **in-house 5-field POSIX cron parser, plain-English explainer, and DST-aware run calculator (`src/engines/cron-parse/`, ~4 KiB gzip, 0 new runtime deps)** supporting commas/ranges/steps, `JAN–DEC`, `SUN–SAT` (`7` = `0`), `@hourly`/`@daily`/`@weekly`/`@monthly`/`@yearly`, POSIX DOM-or-DOW union semantics, and calendar impossibility checks. Explicitly reject 6/7-field expressions and Quartz tokens (`?`, `L`, `W`, `#`) with `CRON_UNSUPPORTED_DIALECT` rather than shipping untested heuristics. The founder can still authorize `croner` later for full Quartz support.

**Corrected (2026-12-23).** The union applies only when neither day field starts with `*`. With `*/2` in one of them, a day has to match both, as in the cronie source (`DOM_STAR`, `DOW_STAR`). The first version ran on either. `robfig/cron` v3, which Kubernetes uses, does run on either for `*/n` with a step above 1; the page says so.

## ADR-047 Lighthouse gate: `lighthouse` with a small script vs. `@lhci/cli` — Accepted (founder, 2026-12-22; Prompt 22)

**Context (`AGENTS R3`, `ADR-021`, `TESTING.md §6`).** The documented Lighthouse gate needs Lighthouse itself; no platform API or existing dependency provides its scores. `@lhci/cli@0.18.0` adds a server, an upload client and `express`, `inquirer` and `open`, none of which this project uses, and it pins an older Lighthouse (`13.9.0`).

**Decision.** Add `lighthouse@13.9.1` (Apache-2.0, 19.6 MB unpacked, 45 packages including transitive ones) as a dev dependency and run it from `scripts/lighthouse.mjs`, which serves `dist/` with Wrangler, takes the median of three runs and applies the gates. Error reporting is switched off. Nothing reaches the browser bundles.

**Consequences.** No stored history or report server; CI logs hold the numbers. Reconsider `@lhci/cli` if trends over time become useful.

## ADR-048 Deployment: manually started workflow and a separate preview Worker — Accepted (founder, 2026-12-22; Prompt 23)

**Context.** DEPLOYMENT.md planned a deploy on every merge, held by a GitHub `production` environment with a required reviewer. GitHub offers required reviewers for private repositories only on Enterprise, and environment secrets for them only from Pro. The founder declined Pro and a public repository (RISKS.md T39). The planned `wrangler versions upload` for previews also fails for a Worker that does not exist yet.

**Decision.** `deploy.yml` runs only through `workflow_dispatch`, with repository secrets. Production also needs `main`, a typed confirmation, a full CI pass for the same commit and the four legal pages. Previews go to their own Worker, `codedatatools-preview`, with `wrangler deploy`. The custom domain is connected in the dashboard, so the token needs no zone access.

**Alternatives.** GitHub Pro: gives environment secrets but still no required reviewers. Cloudflare Workers Builds: deploys outside our CI gates. `wrangler preview`: one preview per branch, but open beta in Wrangler 4.176.0.

**Consequences.** No automatic preview for each pull request, and a merge does not reach the site until someone deploys it. Repository secrets are readable by every workflow in the repository (RISKS.md T41).

**Amended (founder, 2026-12-23).** The preview Worker may also serve a production build for a launch rehearsal, only with `X-Robots-Tag: noindex, nofollow` on every path (DEPLOYMENT.md §5).

**Context changed (2026-12-23).** The founder made the repository public, so the plan limits above no longer apply. The decision stands until he asks for required reviewers or environment secrets.

## ADR-049 CSV to JSON and Hash Generator: in-house engines — Accepted (founder approved both tools, 2026-12-22; Prompt 26)

**Context (`AGENTS R3`, `ADR-028`).** The founder approved CSV to JSON and Hash Generator from the Prompt 26 shortlist. Engines are pure and synchronous (`ARCHITECTURE.md §5`). `crypto.subtle.digest` is asynchronous and has no MD5, which people still need for old checksums. The usual CSV and hash packages (`papaparse`, `hash-wasm`, `@noble/hashes`) would each be a new runtime dependency.

**Decision.** Write both in-house with no new dependency.
- `csv-to-json`: an RFC 4180 parser that also accepts semicolon, tab and pipe delimiters. A value becomes a number only when JSON writes it back unchanged, so `02139` and 17-digit IDs stay strings.
- `hash-generate`: MD5, SHA-1, SHA-256, SHA-384 and SHA-512 over text or raw file bytes. Tests compare it with published vectors and with `node:crypto` at every length from 0 to 300 bytes and at 1 MiB. MD5 and SHA-1 results carry a warning.

**Consequences.** The hash code is for checksums only. It is not constant-time and must not be reused for keys, signatures or passwords. Speed and limits are in `TESTING.md §28`; larger files than 10 MiB would need a streaming design. Both tools stay `draft` until the founder approves their content.

## ADR-050 HTML Viewer: showing pasted HTML safely — Accepted (founder, 2026-12-22; Prompt 26)

**Context.** "html viewer" has about 49,500 US searches a month (`SEO_RESEARCH.md`). `SECURITY.md §3` says HTML tools never render user HTML. Showing a page someone pasted means it could run scripts in our origin, load trackers, or imitate a login form.

**Options.**
| | A. Locked frame on our site | B. Frame on a separate host | C. Do not build |
|---|---|---|---|
| Isolation | Opaque origin through `sandbox`, no scripts | The same, plus another origin | Not needed |
| Setup | One route-level header change | Second host, DNS and its own headers | None |
| Can run the page's JavaScript | No | Possible later | No |

**Decision: A**, static preview only, with all of these rules:
1. The preview is an `<iframe>` with an empty `sandbox` attribute: no scripts, forms, pop-ups, downloads or access to our page. No sandbox permission may be added without a new ADR.
2. HTML enters only through `srcdoc`, in one file (`HtmlPreviewFrame.tsx`). A lint rule and a unit test ban it everywhere else, and `innerHTML` stays banned.
3. The document starts with our own policy, before any user markup: `default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:`. Remote images, stylesheets and fonts do not load, and the page says so. There is no switch to allow them. The engine also disarms `<link>`, `<iframe>`, `<frame>`, `<a>` and `<area>` start tags (`src/engines/html-preview/index.ts` explains how).
4. `/html-viewer` alone gets `style-src 'self' 'unsafe-inline'` and `frame-src 'none'`. A `srcdoc` frame inherits the policy of its page, so inline styles would otherwise be blocked. Its `img-src` leaves out `'self'` (see the second correction). `script-src 'self'` does not change.
5. The preview updates only when the user presses the button, has a visible "Preview" label and border, and never fills the window, so that pasted content cannot pass for our interface.
6. The pasted HTML is never stored, put in a link or shared.
7. The privacy text stays the approved wording in `SECURITY.md §6`.

**Evidence.** A throwaway test in Chromium 2026-12-22 rendered one hostile page with a script, `onerror`, remote and relative images, stylesheet, video, SVG image, object, nested frame, `<base>`, preload, prefetch, preconnect, meta refresh, form and links. With the current site policy alone, relative resources still made requests to our own host and inline styles were lost. With rules 1, 3 and 4, styles worked and the test server received no request, either on load or after clicking the form button and links. DNS lookups were not observed.

**Correction while building (same day).** Counting raw connections instead of requests showed a gap: full Chromium still opened a connection to the other host for prerender hints, frames and clicked links, and WebKit for every clicked link, although the policy stopped every request. That alone shows a tracker the visitor's address. The tag changes in rule 3 close it; the browser test has a listener for each kind and expects none to be reached. `tests/e2e-html-css/html-viewer.spec.ts` now repeats this with more cases in Chromium, Firefox and WebKit. It must pass in all of them before the tool is published.

**Second correction (2026-12-23).** The Firefox test failed now and then: a pasted page's relative image was requested from our own host. Firefox starts loading images while it is still parsing, sometimes before the policy in the document applies, and until then only the inherited page policy holds, which allowed `img-src 'self'`. In Firefox 162, 60 previews caused 30 such requests, all to our own host; other hosts were always blocked by the page policy. With `'self'` removed from this route's `img-src` there were none. The page itself used no image files except the tab icons, which it now embeds as `data:` addresses.

**Large view (2026-12-23).** Tablet width and a large view were added. The large view stays inside rule 5: it is a dialog with our title bar, a border and a 16 px margin on every side, it opens only from our button, and it uses the same locked frame. A browser test measures the margin.

**Consequences.** Pages that depend on JavaScript or remote files will look incomplete. Links do nothing, including links within the page. If inline styles were ever injected into `/html-viewer` itself, the policy there would no longer stop them. If ads are later enabled on tool pages (`ADR-012`), this page must stay without them, because `frame-src 'none'` and the clear boundary around the preview both depend on it. Option B becomes the choice if running JavaScript is ever wanted.

## ADR-051 Image and byte tools: showing user images, in-house engines — Accepted (founder approved building the four drafts, 2026-12-22; Prompt 26)

**Context.** Image to Base64 and Base64 to Image show an image that the user supplied. Until now no tool drew user content except HTML Viewer (`ADR-050`). An SVG can hold scripts and remote addresses, and a small file can claim huge dimensions.

**Decision.**
1. User images appear only in an `<img>`, in one component (`ImagePreview.tsx`). A lint rule bans `<img>` in every other island. Browsers run no script and load no external file in an SVG shown this way. Inline SVG stays banned.
2. The type comes from the first bytes, never from the file name or the declared type. Supported: PNG, JPEG, GIF, WebP, BMP, ICO, AVIF and SVG.
3. Raster images use a `blob:` address that is revoked after use. SVG uses a `data:` address: a `blob:` one belongs to our origin, so opening it in a new tab would run its scripts there.
4. The size is read from the header before the browser decodes anything. Above 50 million pixels, or when a raster image has no readable size, there is no preview; download still works. The limit is a chosen value, not a measured one.
5. All engines are in-house with no new dependency: `image-encode`, `base64-image`, `binary-text`, `hex-text`, and the shared `image-shared` and `bytes-shared`.
6. The site CSP does not change: it already allows `img-src 'self' data: blob:`.

**Alternatives.** A preview inside Base64 Decoder: it would mix two tasks, and that tool must handle any file type. One page for both image directions: rejected for the reason in `ADR-016`. Binary Translator and Hex to Text each have both directions on one page, because people search for the pair together.

**Consequences.** What the browser cannot decode is reported as not displayable. Image parsing itself is left to the browser's own decoder, as on any page with images. The founder approved publishing all four on 2026-12-23.

## ADR-052 Tool content: own section headings and optional example sizes — Proposed (2026-12-23; in use, no founder decision on record)

**Context.** The founder asked for headings that match what people search for on `/yaml-formatter`, examples without byte counts, and 7–10 questions. The template had fixed headings ("How to use <name>"), always showed sizes, and `AEO.md §2` allowed six questions.

**Decision.** Two optional fields in `src/content.config.ts`: `headings` and `showExampleSizes`. A blank line in `definition` starts a new paragraph. The higher FAQ limit applies to YAML Formatter only, by name, in `documentation-audit.test.ts`.

**Consequences.** Pages that set none of these render as before. Other tools can adopt the fields one at a time.

**Update 2026-12-23.** The site-wide content pass (PR 38) adopted them: 42 of 46 tool pages set `headings` and 38 set `showExampleSizes`. The founder approved merging that pull request. No separate decision on this ADR is recorded.

## ADR-053 Open-source license page generated from the build — Rejected (2026-12-23)

**Context.** MIT, BSD, Apache-2.0 and OFL-1.1 ask for the license text to go with the code, fonts and icons the site sends to browsers. A `/licenses` page, generated from the build and checked by it, was merged in PR 41 and shown on the preview only.

**Decision (founder, 2026-12-23).** Do not ship it. The page, its footer link, the build check and `notices:build` are removed, and no other notices file replaces them. The two font licenses in `public/fonts/`, and the license files next to copied icons and data in `src/` stay.

**Consequences.** Updating a shipped package needs no extra step. Whether the site needs a notices page is still open for the legal review (`docs/legal/README.md`, question 9).

## ADR-054 XML Viewer and one shared tree workspace — Proposed (2026-12-23; Prompt 26)

**Context.** The founder approved building an XML Viewer. JSON Viewer already had the editor, tree, filter and keyboard handling, but inside one JSON-only component of about 700 lines.

**Decision.**
1. The body of `JsonViewer.tsx` moves to `TreeWorkspace.tsx`. A tool passes a config that says how to read a row, match a filter and copy. JSON Viewer behaves as before, except that it now shows the "Out of date" badge that the other tools have.
2. The `xml-viewer` engine uses the shared XML parser. The parser now also records source ranges and the namespace of each element. No new dependency.
3. A copied XPath 1.0 path selects exactly one node. Elements in a default namespace use `local-name()`, because a plain name would select nothing. Prefixed names stay, and the reader registers the prefix. The XML declaration and namespace declarations get no path.
4. An element with one text and nothing else is a single row. Attributes have their own rows, so that they can be filtered and copied, and also appear next to the element name.

**Alternatives.** A second copy of the tree component: rejected, because each accessibility fix would be needed twice. Readable paths such as `/urlset/url` for default namespaces: rejected, because they fail in the reader's code. Table view, XPath queries and CSV export, which one competitor has: not built, no demand data.

**Consequences.** A change to `TreeWorkspace.tsx` affects two tools and needs the tests of both. The founder approved publishing it on 2026-12-23.

## ADR-055 Markdown Viewer: in-house parser, preview without parsing HTML — Proposed (founder approved building the draft, 2026-12-23; Prompt 26)

**Context.** "markdown viewer", "markdown preview" and "markdown to html" need a rendered live preview and HTML text. Markdown may contain raw HTML, script links and remote images. The founder has not approved a new runtime dependency.

**Decision.**
1. **Parser:** `src/engines/markdown-render/`, in-house, no dependency. CommonMark 0.31.2 plus GFM tables, task lists, strikethrough and bare addresses. All 652 examples of the specification run as a unit test. Five give a different result on purpose, because GFM links bare addresses.
2. **Preview:** React elements built from the document tree in one file, `MarkdownPreview.tsx`. No HTML is parsed, so `innerHTML`, `srcdoc` and the locked frame of `ADR-050` are not needed, and the CSP does not change. HTML in the source is shown as text, except a short list of tags without attributes, such as `kbd`.
3. **No loading:** images appear as a box with their description. Only `http`, `https`, `mailto` and `tel` links work; they open in a new tab with `noopener noreferrer nofollow`. A relative address is not a link, because it would lead to our own pages.
4. **Live update** while typing. `ADR-050` rule 5 (update on a button press) exists because that preview draws foreign markup. Here only our own elements can appear. The panel stays labelled and bordered.
5. **HTML output:** safe by default: tags are escaped and addresses need a scheme from an allowlist. An option keeps the source HTML and all addresses, and its label says that it is for trusted text only. It never affects the preview.
6. **Bounds:** 50 levels of blocks and of inline elements, 1,000,000 elements, and a limit on text added by repeated link references. The preview stops at 50,000 elements.

**Alternatives.** `micromark` with its GFM extension or `markdown-it`: well tested, but a new runtime dependency that needs founder approval, and the preview would still need a tree or a frame. `micromark` was used once, outside the repository, to compare 70,000 random documents; the differences reviewed were bare addresses in unusual places, white space, or cases where our result follows the specification's own algorithm. The frame of `ADR-050`: it would reload on every key press, lose the scroll position and need a second route with a weaker style policy.

**Consequences.** We maintain about 1,700 lines of parser and HTML writer. Footnotes, alerts, emoji codes, front matter, diagrams and maths are not supported, and the page says so. Showing remote images would need a CSP change and a decision by the founder.

## ADR-056 JSON Schema Validator: in-house interpreter — Proposed (2026-12-23; Prompt 26)

**Context.** The founder approved building this tool. Ajv, the usual library, turns a schema into JavaScript at runtime and needs `unsafe-eval`, which our CSP and `AGENTS R9` forbid. `@cfworker/json-schema` interprets the schema, but would be a new runtime dependency (`AGENTS R3`), works on parsed JavaScript values, and so gives no line numbers and rounds large numbers.

**Decision.**
1. Write the validator in-house (`src/engines/json-schema-validate`) on the existing lossless JSON tree. No new dependency.
2. Support drafts 4, 6, 7, 2019-09 and 2020-12. `$schema` decides; without it, 2020-12 applies. Users can override it.
3. Never load another file. A reference that leaves the schema is an error that says how to include the other schema. The meta-schemas are not built in; the tool checks the keywords itself, with its own messages.
4. Check `format` by default, although the standard makes it optional since 2019-09. A switch turns it off.
5. Warn where the standard is silent but people lose time: misspelled keywords, keywords of another version, rules ignored next to `$ref`.
6. Run only in the worker with a 15 s limit, because a pattern or a branching schema can take very long.
7. Reuse the `compare` template. An optional registry field, `inputNames`, names the two inputs.

**Evidence.** The official test suite runs in `suite.test.ts`: 6,865 cases pass. Not run: files about features we do not have (remote files, custom vocabularies, content decoding, `idn-hostname`) and 39 cases that need another document, counted in the test.

**Consequences.** We maintain the validator ourselves; a new draft means work. Checking is recursive, so nesting is limited to 200 levels. The founder approved publishing it on 2026-12-23.

## ADR-057 SVG tools: one reader, drawn only as an image — Proposed (founder allowed the recommended tools, 2026-12-23; Prompt 26)

**Context.** SVG Viewer and SVG to PNG need the size of a drawing, plain warnings and a preview of unknown files. `ADR-051` allows user images in an `<img>` only.

**Decision.**
1. `src/engines/svg-shared` reads the file with the existing XML parser. No new dependency.
2. The drawing is a copy, not the user's bytes: root element only, with an explicit `width`, `height` and `viewBox`. The DOCTYPE is removed. Entities with plain text are replaced first, because old Illustrator files name their namespaces that way; nested and external entities are errors. The browser therefore never sees an entity.
3. The copy is shown by `SvgCanvas` in `ImagePreview.tsx`, through a `data:` address (`ADR-051` rule 3).
4. Elements are counted with every `<use>` and `url(#…)` reference followed. Above 200,000 nothing is drawn. The number is chosen, not measured.
5. Missing `xmlns` and `xmlns:xlink` are added to the output, with a warning. Nothing else in the user's code changes.
6. SVG tools live under HTML Tools. An image category would need more members than these. (`ADR-062` added one; they are secondary members of it.)

**Consequences.** A warning list is not a security scanner, and the page says so. Costly filters are not counted, so such a file can still be slow to draw.

## ADR-058 SVG to PNG: drawn by the browser, with its own export buttons — Proposed (founder allowed the recommended tools, 2026-12-23; Prompt 26)

**Context.** A PNG needs a renderer. A library such as resvg would add a large WebAssembly file and a CSP change. Every supported browser can already draw an SVG.

**Decision.**
1. The engine only reads the file, with `svg-shared`. The page then loads the drawn copy of `ADR-057` with `loadSvgImage` (in `ImagePreview.tsx`) and draws it on a canvas. A worker cannot do this, because browsers do not decode SVG there.
2. `outputView.ownExport` hides the text output with its Copy and Download buttons, because the result is not the engine's text. The view has its own buttons.
3. Width, height and scale always keep the proportions.
4. The PNG has at most 16,777,216 pixels, the canvas limit of Safari on phones, and 8,192 pixels per side, which is a chosen number.
5. If a browser blocks the export of an SVG with `<foreignObject>`, the tool says so.

**Consequences.** The same file can differ slightly between browsers, and fonts must be installed or embedded.

## ADR-059 Color Converter: in-house color math, sRGB output — Proposed (founder allowed the recommended tools, 2026-12-23; Prompt 26)

**Context.** One page converts between HEX, RGB, HSL and OKLCH. Libraries such as culori cover far more formats than the page needs.

**Decision.**
1. `src/engines/color` has its own parser and the published OKLab matrices. No dependency.
2. Results are sRGB. A color outside it keeps lightness and hue and loses chroma, as CSS Color 4 recommends, and the page says so. Browsers may show such a color differently.
3. `lab()`, `lch()`, `color()` and CMYK are refused by name, not guessed.
4. The contrast ratio follows WCAG 2, uses the mixed color when there is transparency, and is never rounded up.
5. The page shows the visitor's colors only as `style` properties set by React, from values the engine wrote itself.

**Consequences.** The OKLCH value is rounded, so reading it back can change a channel by 1 of 255.

## ADR-060 JSON Schema Generator: own inference, sample always valid — Proposed (founder allowed the recommended tools, 2026-12-23; Prompt 26)

**Context.** `json-to-typescript` already infers types, but it gives every object a name and merges by name. It does not count how often a property occurs, and it does not separate integers from other numbers.

**Decision.**
1. `src/engines/json-schema-generate` merges all values of one place first and describes them afterwards. The order of samples changes only the order of names.
2. The sample must pass its own schema. A test checks this with the validator engine.
3. Nothing is guessed that a sample cannot show: no `enum`, ranges or patterns. `format` is added only when every text has it.
4. Places where the sample says too little are warnings with a position.
5. The nesting limit is 90, because the validator reads 200 levels and each object adds two.

**Consequences.** Repeated structures are written out, not moved to `$defs`.

## ADR-061 Tool options stay in view — Accepted (founder, 2026-12-24; Prompt 26)

**Context.** Most tools kept their options in an "Options" menu. New users did not see that a tool had options at all.

**Decision.**
1. No tool hides its options behind a menu on a desktop. Three or more options go in a panel right of the editors, one or two in a row above them. Between 1024 and 1279 px every tool uses the row, because two editors and a panel do not fit.
2. Phones show a Settings row with the current choices. It opens a sheet from the bottom.
3. `OptionsBar.tsx` holds the panel, the row, the sheet and the dropdown. A tool only lists its options, with a short `label` and a `hint`; `PANEL_MIN_OPTIONS` sets the limit.
4. The controls are native: a checkbox drawn as a switch, `<select>` and `<dialog>`. No new dependency.
5. "Reset options" no longer touches the input. "Clear all and history" does that, in the History menu.

**Consequences.** Several option labels are shorter; help texts and tests use the new names. Whether the panel is hidden is not stored, so it is back on the next visit. Layout: `docs/DESIGN.md §5.6a`.

## ADR-062 Image tools: browser canvas, own category, own PNG writer — Proposed (founder approved the tools and the wider scope, 2026-12-24; Prompt 26)

**Context.** The founder approved Image Converter, Image Compressor, Image Resizer and Image Color Picker. PRD §4.1 had excluded image tools.

**Decision.**
1. The browser reads and writes the images: `loadRasterImage` in `ImagePreview.tsx`, then a canvas. No library, no upload and no CSP change. Output is PNG, JPEG or WebP, because browsers write nothing else.
2. The checks of `ADR-051` stay: type from the bytes, and at most 50 million pixels before anything is decoded. SVG is refused with a link to SVG to PNG. A canvas above the limit of a browser stays empty without an error, so one pixel is tested before each use.
3. Safari writes a PNG when asked for WebP. The page tests this once and leaves WebP out there.
4. Browsers write only full-color PNG. `png-palette` reduces a PNG to 256 colors or fewer (median cut, k-means, dithering) and writes it in a worker. `CompressionStream` compresses it.
5. A size limit is met by a search over the quality, then over the number of pixels. The compressor never returns a file that is larger than the original in the same format.
6. Several images are saved as a ZIP without compression (`zip-store`), at most 30 at a time.
7. The tools share `ImageBatchWorkspace.tsx` and run when a file or a setting changes, so they have no start button. Files are handled one at a time to limit memory.
8. New category `image-tools`. The SVG and Base64 image tools keep their primary category and also appear there.

**Alternatives.** WebAssembly encoders (MozJPEG, OxiPNG, libavif) give smaller files, but each adds a dependency, hundreds of kilobytes and a CSP change. HEIC input needs a large LGPL library. Both can be decided later.

**Consequences.** Files differ a little between browsers. Metadata, color profiles and animation are lost, and the pages say so. The limits of 30 files and 50 MB are chosen, not measured.

## ADR-063 Images to PDF: in-house PDF writer — Proposed (founder approved the tool, 2026-12-24; Prompt 26)

**Context.** The founder approved one PDF tool. It only has to write pages with one image each.

**Decision.**
1. `src/engines/pdf-images` writes the file: catalog, pages, one image and one drawing instruction per page, cross-reference table. No text, fonts, links, scripts or document details, so no title, author or date.
2. A JPEG goes in unchanged (`DCTDecode`) after its metadata segments, and everything after its end, are removed. It is drawn again at quality 0.95 when it has a rotation note, a color profile other than sRGB, CMYK, or a coding that PDF readers do not know.
3. PNG, GIF, BMP and ICO keep every pixel: PNG row filters and zlib, in a worker. WebP and AVIF become JPEG, because PDF has no such formats. Transparent parts become white.
4. "Smaller file" limits the longest side to 2,000 pixels and uses JPEG at 0.75.
5. The image checks, the canvas and the limits per file of `ADR-062` apply. A PDF has at most 100 images.
6. The tool lives in Image Tools. A PDF category would need more members and a separate founder decision.

**Alternatives.** `pdf-lib` and jsPDF can do much more than this page needs, and each is a new dependency.

**Consequences.** The tool cannot open, merge or edit PDF files. The limit of 100 images is chosen, not measured.

## ADR-064 Light theme by default — Accepted (founder, 2026-12-24)

**Context.** Since `ADR-013` a first visit followed the device setting, so many visitors saw the dark site first. The founder asked for the light version by default, with dark as the visitor's choice.

**Decision.**
1. Every first visit is light, whatever the device setting, also without JavaScript.
2. The header button switches between Light and Dark. The "System" choice is gone: with a light default it would be a third state that few people need.
3. `cdt:theme` holds `dark` after a switch to dark. Switching back to light removes it. A saved `dark` from before this change still counts.
4. The browser bar color follows the site's theme. The tab icon still follows the device, because it sits on the browser's own tab bar.

**Consequences.** Visitors with a dark device have to select the button once. Without JavaScript there is no dark theme.

## ADR-065 Logo with smaller squares and the original lettering — Accepted (founder, 2026-12-24)

**Context.** The founder said the header icon and the tab icon were not clear. In the original symbol the gaps are about 7 of 324 units, which is half a pixel at 24 px, so they blur. The founder wants the original artwork kept, and rejected versions that were redrawn on whole pixels.

**Decision.**
1. The symbol is the artwork of `logo-original.svg` with every square at 95% of its size, measured from its own centre. Positions, rounded corners, colours and overall size stay. The two joins stay attached and are a little thicker. The founder chose 95% from 95, 90 and 85%.
2. The same symbol is used in the header (32 px instead of 24), the footer, the favicons (until ADR-067), the phone icon and the sharing images.
3. Header and footer show the lettering of the original file instead of Inter text. It is one inline path, drawn in the header and reused in the footer. The name stays in the page as hidden text.
4. `logo-original.svg` stays unchanged.

**Alternatives.** Symbols redrawn on whole pixels are sharper at 16 px but no longer look like the original. A separate file for the lettering would be one more request before the header is complete.

**Consequences.** At 16 px on an ordinary screen the gaps are narrower than a pixel, so the tab icon stays a little soft there. All sharing images are drawn again. The files keep their names, so a browser that has seen the old icon can show it for up to 7 days.

## ADR-066 Google Analytics after consent — Accepted (founder, 2026-12-24; the release still needs approval; Prompt 24)

**Context.** The site is live and has no visit statistics apart from Cloudflare's totals. The founder chose to add Google Analytics (GA4) with a consent banner. ADR-011 allowed GA4 only with consent and without user content.

**Decision.**
1. Visitors in the EEA, the UK and Switzerland are asked first (founder, 2026-12-24: "ask only where it is required"). Decline and Allow look the same. Elsewhere analytics is on until the visitor declines.
2. The country comes from Cloudflare's `/cdn-cgi/trace` on our own host, so no server code is needed. No clear country, or no answer, means that the visitor is asked. The list is in `src/analytics/config.ts` and needs a review when a consent law starts elsewhere, for example India's in May 2027.
3. Where a visitor is asked, nothing is requested from Google before a yes ("basic" consent mode). Global Privacy Control counts as a no everywhere. A yes lasts 180 days in `cdt:consent`, and so do the analytics cookies. A no stays.
4. **Privacy choices** in the footer reopens the question. A no stops the loaded script with Google's `ga-disable` property and deletes the `_ga` cookies.
5. Analytics never runs on HTML Viewer, Markdown Viewer, JWT Decoder, Password Generator, Random String Generator and the 404 page. The policy in `_headers` blocks Google's script on the five tools too.
6. The code reports page views (and, since ADR-126, that a tool gave a result): canonical address, `utm_` labels made of plain characters, title, and a referrer without its query. Google signals and ad personalisation are off.
7. It runs only on `codedatatools.com`, so previews, tests and local builds are not counted.
8. The settings live in `src/analytics/config.ts`. A production deploy with the placeholder ID stops.

**Settings in the Google account that the code cannot enforce.** Enhanced measurement off (it reports clicked links, downloads and forms), user-provided data collection off (it can search a page for contact details), Google signals off, no link to Google Ads, data retention 2 months. The Privacy Policy describes these settings, so changing one means changing the policy first.

**Advertising.** This banner is not a consent platform certified by Google, which personalised ads need in the EEA, the UK and Switzerland (ADS_RESEARCH.md §1). When ads are added, Google's own certified message can ask for analytics too ([source](https://support.google.com/adsense/answer/16053245?hl=en)) and should replace this banner, so that nobody is asked twice.

**Alternatives.** Asking everyone is stricter, but only people who tap Allow are counted; this was built first and the founder chose otherwise. Cloudflare Web Analytics sets no cookies and needs no banner, but has less detail and is not what the founder asked for. "Advanced" consent mode contacts Google before the answer. A certified platform now would load another company's script on every page before the answer, for ads that do not exist yet.

**Consequences.** Google's script can technically read the pages it runs on. The Privacy Policy says so. Visits by people who decline are not counted, so the figures stay below the real traffic, most of all in Europe. `/cdn-cgi/trace` is a Cloudflare feature: if it disappears, everyone is asked. Sources: [consent mode](https://developers.google.com/tag-platform/security/concepts/consent-mode?hl=en), [policy hosts](https://developers.google.com/tag-platform/tag-manager/csp?hl=en), [opt-out](https://developers.google.com/tag-platform/security/guides/privacy?hl=en), checked 2026-12-24.

## ADR-067 Tab icon with squares at 85% — Accepted (founder, 2026-12-24)

**Context.** After the release of ADR-065 the founder found the header logo good and the tab icon still unclear. At 16 px the gaps of that symbol are about 0.7 px wide, so they turn grey.

**Decision.**
1. The favicons use the same artwork with every square at 85% of its original size. One square starts every 5 px at 16 px, so a square is 4 px and a gap 1 px. The icon is 14 px wide with a margin of 1 px.
2. The files have new names, `tab-icon-light.svg` and `tab-icon-dark.svg`, so that no browser keeps an old icon from its cache.

**Alternatives.** Icons redrawn with unequal squares showed the green centre better, but the founder wants the logo's own shape. Separate 16 px and 32 px PNG files do not help: Chrome takes the 32 px one and shrinks it.

## ADR-068 JSON Diff shows differences inside the documents — Accepted (founder, 2026-12-24)

**Context.** The result was a list of paths below two editors. The founder wants the differences inside the two formatted documents, as other comparison tools show them.

**Decision.**
1. After a comparison the result takes the place of the editors, which stay mounted and keep text and undo history. **Edit** shows them again. With auto-compare on, both stay visible.
2. The engine lays out both documents in the same walk that finds the differences, so list, counts and rows cannot disagree. Each row has a line on the left, on the right or on both. A missing line leaves a striped gap.
3. While key order is ignored, the right side is shown in the order of the left. A field that is only on the right follows the shared field it follows there.
4. Four kinds, each with a sign as well as a color: only in left, only in right, type changed, value changed. Each can be turned off.
5. `DiffRows.tsx` keeps only the blocks near the visible part in the page. It measures blocks, because wrapped lines have no fixed height. It knows nothing about JSON, so Text Diff uses it too.
6. Every value is compared. The limit of 25,000 applies to listed differences only. Before, equal values counted too, and a difference behind them was missed with the text "No structural differences".

**Alternatives.** Two read-only CodeMirror editors with line decorations: wrapped lines of different height would no longer face each other. `@codemirror/merge` compares text and not JSON structure.

**Consequences.** The browser's own page search finds only text in the drawn blocks. Values above 2,000 characters are shortened in the result.

## ADR-069 JSON Diff: matching lists, ignored fields and JSON Patch — Accepted (founder, 2026-12-24)

**Context.** Lists from an API often come back in another order, and fields such as `updatedAt` always differ. The founder approved options for both, and an export as JSON Patch.

**Decision.**
1. Lists are compared by position unless the user chooses a field or any order. Any order looks for equal items first. Objects and lists that are left over are paired in order, because they are usually changed items. Single values that are left over are reported as removed and added.
2. An ignored field is a name (everywhere) or a path with `[*]` for list positions. It stays visible in gray and is counted, so nothing disappears without a trace.
3. The JSON Patch (RFC 6902) always leads to the right document, including the order of lists, because a patch that depends on the settings of a comparison would be wrong elsewhere. Only ignored fields are left out. Objects that repeat a name are refused.
4. Built in-house, without a dependency: `src/engines/json-diff/match.ts` and `patch.ts`.

**Consequences.** The patch is correct, but not always the shortest one: a moved item becomes a replacement or a removal and an addition.

## ADR-070 Editors: find, replace and folding — Accepted (founder, 2026-12-24)

**Context.** An editor draws only the visible lines, so the browser's own page search misses the rest of a long text. Long documents could not be collapsed.

**Decision.**
1. Add `@codemirror/search` 6.7.3 (exact pin). *Need:* search over the whole document, highlighted matches, and replacing as one undo step. *Size:* 138 KB unpacked, loaded only when the search is first opened. *License:* MIT, as is its one new dependency, `crelt`. It is by the same authors as the editor and adds no network access.
2. The panel is our own (`editor-search.ts`): plain text only, no patterns, so a slow pattern cannot freeze the page. It counts up to 1,000 matches. Read-only editors have no replace row.
3. Folding follows the indentation (`editor-folding.ts`) and uses `@codemirror/language`, which was already installed. Plain text has no folding. Copy and download always use the whole text.

**Alternatives.** An own search would repeat match highlighting and the undo handling. Folding by syntax needs a full parser for each language and fails on invalid text.

## ADR-071 Tools remember their settings, never text — Accepted (founder, 2026-12-24)

**Context.** Every visit started with the default settings.

**Decision.** `src/workspace/remembered-options.ts` stores choices that differ from the default under `cdt:opts:<toolId>`. Only menus, switches and whole numbers are stored. A setting with free text (an XML name, an ignored field) can hold private data and is never stored, by type and not by a list of exceptions. Stored values are checked against the current settings when they are read. **Reset options** removes the key. Password Generator and Random String Generator store nothing.

**Consequences.** The Privacy page lists the key. R8 still holds, because no input, output or typed text is stored.

## ADR-072 Sitemap entries hold only the address, in groups — Accepted (founder, 2026-12-24)

**Context.** The sitemap gave a `lastmod` for tools, guides and site pages but not for the home, directory and category pages, and `/guides` stood behind the tools. The founder asked for a clean and consistent file.

**Decision.** Every `<url>` has only a `<loc>`. The order is: core pages, categories in registry order, tools by URL, guides by URL, site and legal pages. `public/_headers` adds the charset to the content type. This replaces the `lastmod` part of ADR-020.

**Alternatives.** Keeping `lastmod`: Google uses it when it is reliably accurate, to decide when to crawl a page again. `priority` and `changefreq` were never sent, and Google ignores them.

**Consequences.** Search engines no longer learn from the sitemap which pages changed. `lastMeaningfulModified` stays in the registry, and guides keep their dates on the page and in the structured data. Order has no effect on ranking. Source: [Google, build a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap?hl=en).

## ADR-073 Open a result in another tool in place — Accepted (founder, 2026-12-24)

**Context.** Going from JSON Formatter to JSON Diff meant copying, opening a page and pasting. The founder asked for the editor to change in place, without a page load.

**Decision.**
1. **Open in** in the output toolbar lists the tools that read the format of the result. The list comes from `io` in the registry (`src/registry/open-in.ts`), so new tools join by themselves.
2. The next tool's own static page is fetched from our host. Its `<main>`, title, description, canonical link and structured data replace the current ones, and the address changes (`src/client/tool-page.ts`). What is on the screen is therefore always the page of the address, and every page stays a normal static page for search engines.
3. The text is handed over in memory (`src/workspace/handover.ts`). It is never stored, sent, or put into the address or the history entry, which holds a counter only. **Back** and **Forward** bring earlier inputs back while the page stays open. After a reload they are gone (R8).
4. The next tool runs at once. JSON Diff and Text Diff take the result on the left and wait for the right side.
5. Pages with their own security policy in `public/_headers` can neither be entered nor left this way, because a policy belongs to a page load. These are HTML Viewer, Markdown Viewer, JWT Decoder, Password Generator and Random String Generator.
6. With analytics on, the change is reported as one page visit, as a page load would be.

**Alternatives.** A client-side router for the whole site: much more code for the same result. Session storage and a normal page load: stores user text and shows a loading page.

**Consequences.** Code that sets up something inside `<main>` must be called again in `show()`.

## ADR-074 Improvements to thirteen tools — Accepted (founder, 2026-12-24)

**Context.** The founder approved a list of improvements to existing tools. Most follow existing patterns. These choices are not obvious from the code.

**Decision.**
1. **Quartz is chosen, never guessed.** Quartz and standard cron give the same digits other meanings (Sunday is 1 in Quartz and 0 in cron), so the Cron Expression Parser asks for the syntax. Switching rewrites the expression only when the other syntax can say the same.
2. **Time zones** come from `Intl.supportedValuesOf('timeZone')`, in our own combobox (WAI-ARIA list autocomplete) and without a library. Zones that browsers list under a replaced name appear under the current one and are found by both.
3. **Passphrases** use the EFF large word list (7,776 words, CC BY 3.0 US). The list is a data file in the repository, not a package. The licence asks for credit, which stands on the tool page. Size: 62 KB, 24 KB compressed, loaded by the Password Generator page only.
4. **HMAC** reuses our own hash functions (ADR-049). The key is a text setting, which is never remembered (ADR-071).
5. **Second views** of a result, such as the parts of an address or all hashes, use `outputView` with `optional`. Copy and Download always use the text.

**Alternatives.** `cron-parser` and `cronstrue`: two dependencies, and neither explains a rejected field as the page does. A shorter word list: 10 instead of 12.9 bits per word.

**Consequences.** Renamed zones have to be added to `src/islands/workspace/timeZones.ts` by hand.

## ADR-075 Tool pages differ in what they need — Accepted (founder, 2026-12-24)

**Context.** All tool pages had the same sections in the same order, several showed example settings in the notation of the tests, and the footer had a slogan. The founder asked for pages that are less uniform, without losing search value.

**Decision.**
1. Addresses, titles, H1 and search descriptions of tool pages stay as they are.
2. A small tool may leave out the troubleshooting section and explain its few problems where they belong. The audit lists these tools by name.
3. An example whose input is a list of settings also has `shown`, the same settings in words.
4. Image tools show real results of the tool as small WebP files in `public/examples/`.
5. The error reference is written for the visitor and not in terms of the code.
6. The footer has no slogan, and the line under the H1 of the home page names tasks.
7. The texts are changed in batches. The first covers ten smaller pages and the four that still had the default headings. The most visited pages follow after a look at Search Console.

**Consequences.** `shown` is written by hand; a test compares its numbers with the real input. Rewritten pages say that the founder has not read the text yet.

## ADR-076 Homepage as a list of all tools, light sharing images — Accepted (founder, 2026-12-24)

**Context.** The homepage had 41 cards of equal weight: featured tools, categories and every guide. The founder chose between mock-ups.

**Decision.**
1. The homepage lists every published tool once as a text link under its primary category, as `/tools` does. The category name links to the category page. Descriptions stay on `/tools`.
2. The six tools under the search field are chosen by hand (`HOME_QUICK_LINKS`). They are no ranking.
3. Four guides are chosen by hand in `HomeView.astro`, each with a line about what it found. All others are on `/guides`.
4. The H1, title, description, search field, Recently used and Favorites are unchanged.
5. Sharing images use the light theme and plain backgrounds. They have new addresses under `/brand/sharing/`, because the old ones are cached.

**Consequences.** Every tool is one click from the homepage. Fifteen guides are now two clicks away instead of one. The `featured` flag is used by the footer only.

## ADR-077 One page design: rows, one left edge, links beside the text — Accepted (founder, 2026-12-24)

**Context.** The founder found the design inconsistent between pages and parts of it generic: card grids, counts, a Recently used panel on the homepage, controls that nobody needs. Page widths differed (896, 1200 and 1440 px), so the content jumped sideways between pages. About, Contact, Privacy and Terms are fine as they are.

**Decision.**
1. Every page uses the 1440 px container of the header. Running text is at most 896 px wide and left-aligned.
2. Tools and guides are listed as rows with a line between them. `ToolCard` and `ToolGrid` are gone.
3. `/tools` keeps a text filter and "Favorites only". Category select, sorting, grid and list view and the jump list are gone.
4. The homepage no longer has the Recently used and Favorites panels. Both stay in the header, where "Clear history" and "Clear favorites" are now too.
5. On tool pages and guides, related links stand beside the text. FAQ answers are always in view. Messages have readable names next to their codes in the HTML.
6. The rules for new pages are in DESIGN.md §5.0.

**Alternatives.** Restyling the cards: they would still repeat the same box dozens of times. Centred text pages: the left edge would differ from the workspace above.

**Consequences.** Addresses, titles, H1s, descriptions and internal links do not change. The Privacy Policy still lists `cdt:directory`, which earlier visits may have stored; the row can go when the founder next edits that page.

## ADR-078 QR codes, Excel files, curl and JSONPath without new packages — Proposed (2026-12-25)

**Context.** The founder asked for more tools and gave this work the choice of tools and packages (2026-12-24). QR codes and conversions between CSV and Excel are searched the most; curl conversion, JSONPath and chmod are searched by developers.

**Decision.**
1. All six engines are in-house. A new package was considered for each: SheetJS is large and its current versions are not on npm, ExcelJS needs Node modules, and the curl converters bring a shell parser in WASM. We need one sheet of values, five languages and one standard.
2. `src/engines/xlsx-shared` reads and writes ZIP and XML for workbooks, with its own DEFLATE, because the browser's compression streams are asynchronous and engines are not.
3. A new category, `/csv-tools`, holds the two Excel tools. CSV to JSON and JSON to CSV are listed there as well and keep their addresses and breadcrumbs.
4. In a CSV, a value becomes a number or date only if nothing is lost. A comma counts as a decimal sign only in files with semicolons. Text such as `=1+1` never becomes a formula.
5. JSONPath follows RFC 9535 only. Older forms such as `(@.length-1)` are refused with a message.
6. QR codes are static. No logo in the middle, no scan counting, no redirect through our domain.

**Consequences.** Old `.xls` files, workbooks with passwords, charts and several sheets in one file are out of scope. The code generated for curl must be looked at again when a language's usual library changes.

## ADR-079 PDF tools: pdf-lib to write, PDF.js to draw — Accepted (delegated by the founder, 2026-12-24)

**Context.** The founder asked for PDF tools. Existing PDF files have to be opened, drawn, changed and encrypted in the browser, under a policy that allows neither WebAssembly nor inline styles.

**Decision.**
1. `@cantoo/pdf-lib` 2.11.1 (MIT) reads and writes PDF objects and encrypts. It is the maintained fork of `pdf-lib`, which had its last release in 2021 and cannot decrypt. About 252 KB gzip, only in the worker of `src/engines/pdf-tasks`.
2. `pdfjs-dist` 6.5.438 (Apache-2.0, Mozilla) draws pages. The legacy build is used for older Safari versions. 156 KB plus a worker of 396 KB gzip, loaded when the first file is opened. Scripts in PDFs, XFA and WebAssembly are off.
3. `integrations/pdfjs-files.mjs` publishes the character maps, substitute fonts and JavaScript decoders of PDF.js under `/pdfjs/<version>/`. They are fetched only for files that need them.
4. `src/engines/pdf-document` copies pages itself. `copyPages` of pdf-lib loses bookmarks, form fields and links between pages. Our copy takes only what the chosen pages use, so a removed page cannot be recovered.
5. Protecting works around two faults: pdf-lib leaves texts in stream dictionaries unencrypted, and PDF/A forbids encryption, so that claim is removed.
6. The PDF tools use the `image` template. `PdfBatchWorkspace.tsx` is shared by the tools that treat files one by one.
7. The category is `/pdf-tools`. Images to PDF stays in `/image-tools` and is a second member.

8. What is added to a page goes through `src/engines/pdf-document/draw.ts`. It writes in the direction in which a page is shown, never changes objects that other pages share, and marks numbers and watermarks as artifacts for screen readers.
9. The built-in fonts of PDF cover Latin letters only. Other scripts are drawn by the browser and added as a transparent picture, because embedding fonts would add several megabytes.
10. Redact PDF replaces every page that has a box with a picture of 200 dpi. Removing single letters from a page is not reliable enough: the same text can be in a form field, a link, a hidden layer or a font. Bookmarks, attachments, details and the structure for screen readers are left out of the whole file.
11. Edit PDF Metadata always removes XMP, a second copy of the details that readers prefer over the first.

**Rejected.** MuPDF (AGPL), PDFium and qpdf (WebAssembly), the original `pdf-lib` (unmaintained, no decryption), and an own reader (too many damaged files in practice).

**Consequences.** Two packages to update; PDF.js gets security fixes often, so its updates should not wait. Both are pinned. The file `/pdfjs/` changes its address with each version.

## ADR-080 Tools update as you type, and say less — Accepted (founder mandate, 2026-12-24)

**Context.** The founder asked for a scan of every tool and for changes to whatever looks generated or lacks a human feel, and let Claude approve the changes for the preview. Every workspace started with "Waiting for input", zeros in the status bar and a button to press, although the result usually takes a few milliseconds. Labels and messages used the vocabulary of the code ("Auto-process on input", "heuristic repairs applied", "POSIX union active").

**Decision.**
1. **"Update as you type" is on** until the visitor turns it off. This replaces the manual first use of D4. Text Diff and JSON Diff keep the button, because their result takes the place of the editors. The limits for large inputs stay: above them the tool waits for the button. The storage key and its meaning do not change, so an earlier choice still counts.
2. **The status bar shows a value only when it says something.** No zeros, savings only in the minifiers, the time only from one second.
3. **Labels are in sentence case and in the words of a visitor.** Engine messages follow DESIGN.md §5.0, rule 11. Error codes do not change.
4. **Toolbar buttons that everybody knows by their icon** lose their label when the panel is narrow, so the panel name stays readable.
5. The generators show the strength of the result in the list header instead of a row of badges.

**Alternatives.** Hiding the switch: some visitors want a stable result while they edit. Updating in the diff tools too: the editor would disappear while typing.

**Consequences.** Browser tests that need an outdated result start with the switch off (`startManual` in `tests/support/settings.ts`).

## ADR-081 Code from JSON, TOML and bcrypt without new packages — Proposed (2026-12-25)

**Context.** Six tools turn JSON into classes, two convert TOML, one hashes with bcrypt. quicktype covers more languages but is large and built for a command line. The TOML packages lose digits of large integers or the order of number-like keys.

**Decision.**

- `src/engines/json-types/model.ts` reads the sample once and gives each language the same model. A language is one short file that writes names, types and annotations.
- `src/engines/toml-shared` reads TOML 1.1 into maps, so `__proto__` and number-like keys are ordinary, and integers are BigInt.
- bcrypt is written out in `src/engines/bcrypt/blowfish.ts`. The 1,042 constants are the binary digits of pi and are calculated at the start in a few milliseconds. It always runs in a worker.
- JWT Encoder signs with shared secrets only. The secret is a text setting, which the site never stores (ADR-071).

**Consequences.** No new package. A new language needs a writer and a compiler run. bcrypt above cost 15 is refused, because it would take longer than a visitor waits.

**Open.** JWT Encoder and Bcrypt Generator handle credentials like the tools in `NO_ANALYTICS_TOOL_IDS`. Adding them there changes a sentence in the Privacy Policy, which is the founder's text.

## ADR-082 JSON Repair mends punctuation and never makes up a value — Accepted (delegated by the founder, 2026-12-25)

**Context.** JSON Repair refused a missing comma, a missing bracket and a text that was cut off. Those are the reasons why most people look for such a tool, together with answers of a chatbot that have a sentence or a Markdown fence around the JSON.

**Decision.** The tool adds missing commas and closing brackets, straightens curly quotes, doubles a lone backslash, writes `.5` as `0.5`, and removes text before and after the JSON. When the text ends inside an entry, a text value is closed where it ends, and an entry without a value is dropped. A value is never made up: `NaN`, `007`, `{"a": }` and a quote that was forgotten in the middle are still refused. Every change is listed with its position, and the strict parser checks the result.

**Rejected.** Turning `NaN` into `null` and an unknown word into text, as `jsonrepair` does: both change data in a way that is easy to miss.

**Consequences.** A comma is added only where the next entry clearly starts (a key with its colon, or white space between two items), so `'can't'` is refused and not split.

## ADR-083 Six image tools on one batch workspace — Proposed (2026-12-25)

**Context.** Turning, graying, marking, rounding, icons and DPI are asked for as separate tasks. All of them take several images and give one new file for each.

**Decision.**

1. The six tools are configurations of `ImageBatchWorkspace`. `imageSaving.ts` holds the shared format setting. No new package.
2. Geometry and color math live in pure engines (`src/engines/image-*`), which the examples of the pages use too.
3. Change Image DPI edits the bytes of the note in JPEG and PNG and never decodes the image. It is the one image tool that keeps camera details, and its page says so.
4. ICO files hold bitmaps up to 128 px, for old programs, and a PNG for 256 px.
5. `settings-shared` takes the readers of example settings out of `pdf-shared`, since image tools use them now.

**Consequences.** Crop, blur and an EXIF viewer need a different screen and are not part of this step.

## ADR-084 Twelve small tools without new packages — Proposed (2026-12-25)

**Context.** The founder asked for more niche tools.

**Decision.** All twelve are written in-house: each is a short engine over platform features (`Intl`, Web Audio) or a fixed table. The reference tables (ASCII, HTTP status codes) share `LookupWorkspace.tsx`. HTML to Markdown reads the text with its own small parser, so pasted markup is never put into the page.

**Consequences.** The HTTP list follows the IANA registry and has to be updated by hand. The HTML reader repairs less than a browser does.

## ADR-085 No analytics on JWT Encoder and Bcrypt Generator — Accepted (founder, 2026-12-25)

**Context.** Both tools take a secret or a password, like the tools that ADR-066 keeps analytics off.

**Decision.** `bcrypt-generator` and `jwt-encoder` are added to `NO_ANALYTICS_TOOL_IDS`, with the strict policy in `public/_headers`. The founder approved the change to the Privacy Policy, and the removal of its `cdt:directory` row.

**Consequences.** These pages can neither be entered nor left in place with "Open in" (ADR-073). This closes the open point of ADR-081.

## ADR-086 Six more image tools, without new packages — Proposed (2026-12-25)

**Context.** Cropping and hiding need boxes on a picture. Joining, splitting and animating need an ordered list. Removing metadata must not recompress the photo.

**Decision.**

1. Crop and Blur use `BoxStage` on one image (`PictureEditor.tsx`). Merge, Split and GIF Maker share `ImageListWorkspace.tsx`.
2. Metadata is removed from the file bytes of JPEG, PNG and WebP; the picture data is not decoded. The orientation note stays when it is needed.
3. The GIF writer is in-house and reuses the palette code of the PNG compressor. A LZW reader written for the test checks it.
4. Blur replaces pixels with large squares before smoothing.

**Consequences.** No HEIC, no face detection, no video input. GIF frames are stored whole, so files are larger than those of optimizing programs.

## ADR-087 QR reading with jsQR; barcodes, text and Markdown to PDF — Proposed (founder chose the tools, 2026-12-25)

**Context.** The founder asked for a QR code scanner among 26 new tools. `BarcodeDetector` is missing in Firefox and Safari.

**Decision.**
1. `jsqr` 1.4.0 (Apache-2.0, no dependencies, about 280 kB unpacked) reads QR codes, loaded only on the scanner page. It has had no release since 2021; it only reads pixels that the browser decoded.
2. Barcodes are written in-house. The output of all five types was read back with ZXing on 2026-12-25.
3. Text to PDF uses the built-in fonts through `@cantoo/pdf-lib`. Markdown to PDF uses the print function of the browser, so every script prints and no library is added.

**Consequences.** No camera scanning, so `Permissions-Policy` stays as it is.

## ADR-088 A PNG and favicon.ico for search engines — Proposed (2026-12-25)

**Context.** Google showed a globe instead of the site's icon. The site was one day old, and Google says that a new icon can take several days to several weeks. But its [list of formats](https://developers.google.com/search/docs/appearance/favicon-in-search) (checked 2026-12-25) has no SVG, and both `rel="icon"` files were SVG. `/favicon.ico` did not exist.

**Decision.**

1. The pages also link `/brand/search-icon.png`, 192×192, without `media`, and `/favicon.ico` exists with 16, 32 and 48 px. Both are the light tab icon of ADR-067 on opaque white, because search engines use one icon on light and dark pages.
2. The link stands before the SVG links. Chrome then still takes the SVG files and does not download the PNG.
3. HTML Viewer leaves the link out, because its policy allows no image files (ADR-050). Google reads the icon from the home page.
4. The addresses stay the same from now on, as Google asks.

**Consequences.** Google does not promise to show an icon. Browsers that cannot use an SVG icon now show this one.

## ADR-089 HEIC decoding with heic-to (LGPL-3.0) — Proposed (founder approved the tool and the licence note, 2026-12-25)

**Context.** Chrome, Firefox and Edge cannot decode HEIC, the format of iPhone photos.

**Decision.** `heic-to` 1.6.7 (libheif compiled to JavaScript, LGPL-3.0), its `csp` build, which needs neither WebAssembly nor `eval`. About 785 kB compressed, loaded only after a photo is chosen. It starts a worker from a `blob:` address, which `worker-src` already allows. The tool page names the library, the licence and the source code; there is no `/licenses` page (founder, PR 54). The library file is shipped unchanged as its own chunk, so it can be replaced.

**Consequences.** HEVC is covered by patents. The founder was told before approving. Camera data is not carried over.

## ADR-090 Video, GIF and audio tools on browser media features — Proposed (founder chose the tools, 2026-12-25)

**Decision.**
1. The CSP gains `media-src 'self' blob:`, so that a video the visitor chose can play from memory. It opens no network source.
2. Video to GIF takes frames with `<video>` and a canvas and reuses the in-house GIF writer. GIF Compressor has its own small GIF reader, because `ImageDecoder` is missing in Safari.
3. Audio Cutter decodes with the Web Audio API and writes WAV. MP3 output would need an encoder library and is not included.

## ADR-091 Mermaid Editor, with inline styles on its page only — Proposed (founder chose the tool, 2026-12-25)

**Context.** Mermaid places `<style>` elements and style attributes while it lays a diagram out. `style-src 'self'` blocks them.

**Decision.** `mermaid` 12.4.1 (MIT), loaded only on `/mermaid-editor`. That page's CSP adds `style-src 'unsafe-inline'`, as ADR-050 does for HTML Viewer; scripts and network hosts stay as everywhere. Mermaid runs with `securityLevel: 'strict'`, and the diagram is shown as an image, which runs no script and loads nothing. 13.0.0 was nine days old, so the version before it is pinned.

**Consequences.** Injected style rules would be possible on this one page if Mermaid's sanitising failed. It is a large download.

## ADR-095 Charts drawn in-house as SVG, and a category for them — Proposed (2026-12-25)

**Context.** The founder chose seven data visualization tools. Compressed, Chart.js is 72 KB and ECharts 203 KB. Canvas libraries give no SVG file and no text that a screen reader or a search can reach. Vega builds code from strings, which the Content Security Policy forbids.

**Decision.**

1. `src/engines/svg-draw` holds a small tree of SVG elements. The same tree becomes a file (`svgText`, which escapes everything) and React elements on the page (`FigureView.tsx`), so text of the visitor is never joined into markup by hand.
2. `src/engines/chart-shared` reads the table, chooses labels and values, and draws. Chart Maker, Pie Chart, Bar Graph and Line Graph Maker are the same engine with other defaults and other settings.
3. Text widths come from the published widths of Helvetica, which Arial shares, because an engine has no canvas to measure with.
4. The eight colors are a fixed order that was checked for color blindness. A color belongs to a column and stays when others are switched off. There is no ninth color and no second value axis.
5. `ToolWorkspace` views can offer settings that come from the data, such as the names of columns (`ViewSettings`). They go to the engine and are never stored, because they are the visitor's content.
6. A new category, `/chart-tools`, holds the chart tools, the Venn diagram and the word cloud.
7. An example on a tool page may have `settings`. Tools that draw show the real picture there, made at build time.

**Consequences.** No new package. A new kind of chart is one more branch in `draw.ts`. Dates other than ISO 8601 are labels, since 03/04 can mean two days.

## ADR-096 Venn diagram and word cloud layout — Proposed (2026-12-25)

**Decision.**

1. Circles of a Venn diagram always have one size. The parts of the text are placed by the free width of each part at each height, in one type size for the whole picture. Four circles are not offered.
2. The word cloud places boxes along a spiral from the middle, largest first, and makes everything smaller until all words fit. The start value is fixed, so the same text gives the same picture. `textLength` keeps every word in its box when a device has another font.
3. Common words are skipped in English, German, Spanish and French from a list in the repository.

**Consequences.** Areas in a Venn diagram do not show amounts, and the page says so.

## ADR-097 JSON as a diagram — Proposed (2026-12-25)

**Decision.** JSON Visualizer has its own page beside JSON Viewer: one shows structure and gives a picture, the other is for reading and searching. Boxes are made level by level up to 400, so a limit cuts the deepest ones. Rows that hold a box are buttons in the drawing, reachable with Tab.

**Consequences.** Large documents start partly closed, with a note.

## ADR-100 Browser extension for Chrome and Edge — Accepted (founder approved the mockups and the build, 2026-12-25)

**Context.** The founder asked for a small extension: right-click actions for selected text, and the tool search in a popup. The site promises that input is not uploaded and never enters an address (AGENTS R8), so the usual `?input=` link is out.

**Decision.**

1. `extension/` holds the source, `scripts/build-extension.mjs` builds it with the TypeScript that is already installed. No new package. It reuses `src/lib/search.ts`, `src/lib/prefs.ts`, the icons, the logo and the colours of `global.css`, and carries a copy of `search-index.json`.
2. **Handover.** The extension keeps the selected text in `chrome.storage.session` (memory only) under the ID of the new tab and opens the plain tool address. The page asks for the text with `chrome.runtime.sendMessage`; the extension checks origin, tab and address, deletes the text and answers once. `externally_connectable` lets in only the site of that build, so no permission for a website is needed.
3. **Permissions:** `contextMenus`, `activeTab`, `scripting`, `storage`. The selection is read from the page after the click, because the text that Chrome passes along has lost its line breaks; that text is the fallback.
4. **Favorites** come from the site, which sends the tool IDs whenever it is open. Recently used tools are the extension's own list.
5. The site knows the extension by ID (`EXTENSION_IDS` in `src/client/extension.ts`). The test build has a fixed ID; each store assigns another one, which has to be added there before that version can fill in text.
6. Shortcut `Alt+Shift+K`: `Ctrl+K` belongs to the address bar in Chrome.

**Consequences.** New tools appear in the popup with the next version of the extension. Before publication, the Privacy Policy needs a section about it, which the founder approves.

## ADR-101 Search forgives filler words and misspellings — Proposed (2026-12-25)

**Context.** ADR-006 left out typo tolerance until a test showed that it is missed. Of 138 everyday phrases tried on the live index, 17 found nothing. Six name something the site has no tool for, three were missing as aliases (added), and the other eight were filler words ("format json online"), misspellings ("jason formatter") and spaces ("base 64 decode", "urlencode").

**Decision.** The strict search stays as it is and always goes first. Only when it finds nothing, `src/lib/search.ts` tries again without filler words, and then with one wrong letter in words of four to seven letters or two in longer ones, over names and aliases only. The search window heads such guesses "Closest matches". Still no package.

**Consequences.** Queries that worked before give the same list in the same order. A guess can be wrong ("unit converter" offers Unix Timestamp Converter).

## ADR-102 Open a finished file in another tool — Accepted (founder, 2026-12-25)

**Context.** "Open in" (ADR-073) worked for text only. After resizing an image or merging PDFs, a visitor had to save the file and choose it again on the next page.

**Decision.**

1. Image and PDF tools have the same **Open in** menu, from the first file on. It uses the in-place change of ADR-073, and `Handover` carries `File` objects next to texts. Files stay in memory: nothing is stored, sent or put into the address.
2. `io` in the registry says only "binary", so `FILE_TOOLS` in `src/registry/open-in.ts` lists what each tool takes and makes. A unit test fails when a new tool with `template: 'image'` is missing there.
3. Tools that make their file on request (Merge PDF, Crop Image, Sign PDF) make it when a tool is chosen, without a download.
4. Tools for one file are left out of the menu while there are several results. Protect PDF offers no next tool, because the next one would ask for the password at once, and no tool leads to Unlock PDF.
5. `DropArea` receives the files, so every tool that takes dropped files takes handed-over ones too. **Back** brings the files of the earlier tool again, not its page ranges or boxes.
6. On phones, Sample goes away once there is a file, which keeps the buttons in one row.

**Consequences.** Files of earlier steps stay in memory until the page is left.

## ADR-103 The homepage search takes a file or a text — Accepted (founder, 2026-12-25), point 1 replaced by ADR-105

**Context.** With 159 tools, a visitor who has a file or a copied text must first know the name of the tool that fits. A separate box under the search was tried on the preview; the founder rejected it and chose the search field instead.

**Decision.**

1. The search field of the homepage also takes a chosen, dropped or pasted file or text. The usual results list then says what it looks like and offers up to seven tools. There is no second box.
2. A few pasted words stay a search: one line of at most 80 characters in which nothing but plain text is recognised. Everything else counts as content, and typing always searches.
3. `src/lib/detect.ts` decides from the first bytes, the ending of the name and the shape of the text. `src/registry/fitting.ts` lists the tools for each kind, the best one first. A wrong guess only offers other tools.
4. Choosing a tool opens it in place through ADR-073 and ADR-102, so the content stays in memory. Nothing is stored, sent, counted or put into the address.
5. Tools with a security policy of their own (JWT Decoder, HTML Viewer, Markdown Viewer) cannot be entered in place. They are links, and their line says that they open empty.
6. Several files work for images, HEIC photos and PDFs of one kind; two texts go to the tools that compare.
7. Only the homepage does this. On other pages the search takes words, and without JavaScript the field links to the list of tools.
8. The code of the tool pages, with the editor, loads only when a tool is chosen. `check:build` allows the homepage that one `import()`.

**Consequences.** A new tool that should appear here is added to `FITTING`. Texts above 10 MB are opened in the tool itself.

## ADR-104 Tools work without a connection — Accepted (founder, 2026-12-25)

**Context.** Every tool runs in the browser, yet without a connection its page did not open. A PWA was out of scope for v1.

**Decision.**

1. `public/sw.js` keeps the site's own files that a visitor opened: pages in `cdt-pages`, scripts, fonts and icons in `cdt-files`. No package, no build step.
2. Pages and the search index come from the network first and from the copy only when that fails, so nobody stays on an old version. Files with a hash or version in the address come from the copy first.
3. Only what was used is kept. Keeping the whole site would download 38 MB.
4. Addresses are kept without the part after "?". What a visitor types or opens is never part of a request, so the worker cannot see it. Requests to other hosts are left alone.
5. `/offline` appears for a page that was never opened and links to the tools that were. It is not indexed and not in the sitemap.
6. `site.webmanifest` lets browsers offer to install the site. The site itself shows no install prompt.
7. "Clear stored data" on the Privacy page also deletes the copies.

**Consequences.** A tool that was opened but never used can lack a part that loads on first use. At most 200 pages and 500 files are kept; the oldest go first. HTML stays on the device after a tool is renamed or removed, but is seen only offline.

## ADR-105 Homepage with tabs and a picture for every tool — Accepted (founder, 2026-12-26)

**Context.** The founder did not like the homepage: about 100 text links on the first screen, almost no color, and PDF tools out of view. After looking at five other tool sites, they chose between nine drawn designs, and picked the quietest layout with a drawn picture for each tool.

**Decision.**

1. The homepage opens with 20 tools chosen by hand (`HOME_PICKS`), each with its picture and one short line. They are no ranking. They replace the six links of `HOME_QUICK_LINKS`.
2. Nine tabs (`HOME_TABS`) show the tools of a kind in place, from the search index that the search already uses. They are links to the category pages, so they work without JavaScript, in a new tab and when the index cannot be loaded. The tab stands after "#" in the address, so that Back from a tool shows it again.
3. The pictures are one file made by a script (DESIGN.md §3.9), loaded once and kept by the browser. This replaces "no colourful per-tool icons" in the design principles and, for the homepage only, "lists are rows, no icons" of ADR-077.
4. The search field of the homepage is gone; the search in the header does the same. A dropped file and a pasted text still work anywhere on the page. This replaces point 1 of ADR-103.
5. The list of all tools by category (ADR-076), the H1, title, search description, addresses and guides stay.

**Alternatives.** Boxes around the tools on a tinted page, a dark top with six colored groups, a side menu, one row or column for each kind. The founder saw them all.

**Consequences.** A new tool needs a picture; a unit test fails without it. A new category has to be added to `HOME_TABS`. On phones there is no way to give the homepage a file, only a pasted text.

## ADR-106 Lottie animations with the light build of lottie-web — Proposed (founder approved the tool, 2026-12-26)

**Context.** Designers send animations as Lottie, which is JSON. People open such a file in a JSON tool and see only code. Drawing the format is a project of its own, so R3 (b) is not met by existing code or a browser feature.

**Decision.**

1. `lottie-web` 5.13.0 (MIT, no dependencies), its `lottie_light` build: SVG only, about 47 KB compressed, loaded once there is an animation. The full build runs expressions with `eval`, which the Content Security Policy forbids. dotLottie players need WebAssembly, which it forbids as well.
2. `src/engines/lottie-read` prepares the file first. It takes out addresses (pictures, fonts, data files, split animations), IDs and classes for page elements, 3D cameras (the player stops at them) and sound. It refuses compositions that contain themselves and files that expand to more than 20,000 layers or 1,000 copies. The page says what was left out.
3. JSON Viewer and JSON Formatter say when their input is an animation and open it in place (ADR-073). `src/lib/lottie.ts` decides, and the homepage uses the same test.
4. With "reduce motion", the animation waits for Play.

**Alternatives.** Packed `.lottie` files, GIF and video export are left for later.

**Consequences.** One more runtime package on one page. Animations with expressions can look different, and the page says so.

## ADR-107 Search first on the homepage, and a lighter list of all tools — Accepted (founder, 2026-12-26)

**Context.** The founder asked for the search to be prominent and centred, quick links under it, more refined rows, and a list of all tools that does not read like a sitemap.

**Decision.**

1. A large search sits under the subtitle. It opens the search dialog, and without JavaScript it links to the list of tools. The search of the header is hidden on the homepage until the large one has scrolled away. This replaces point 4 of ADR-105 as far as the field goes; dropped files and pasted text work as before.
2. Six quick links (`HOME_QUICK` and the PDF category) stand under it. They are chosen by hand and are not called popular.
3. Each category in the list of all tools is a disclosure with its count, small pictures and a link to its page. All are open in the HTML; a script closes them below 768 px. Every tool stays a link in the page.

**Consequences.** The top of the homepage is centred, an exception to DESIGN.md §5.0 rule 1.

## ADR-108 Data tools from the founder's list, without new packages — Accepted (founder, 2026-12-26)

**Context.** The founder asked for the tools seen on JSON Crack and TinyWow that need no new outside library.

**Decision.**

1. JSON to Rust, XML to CSV, XML to Excel, Excel to XML, CSV Splitter, Excel Splitter and Mock Data Generator join existing categories. They reuse the engines for JSON types, XML, CSV and .xlsx.
2. The splitters hand out one ZIP file, written by the ZIP writer of the .xlsx tools, which now marks names as UTF-8.
3. JSON Visualizer also reads YAML, XML and CSV, which it turns into JSON first, and marks the rows that match a search.
4. Mock data uses invented names and example.com addresses, and the same seed gives the same records.

## ADR-109 Image tools and a ZIP maker from the founder's list — Accepted (founder, 2026-12-26)

**Context.** The second batch of the list behind ADR-108, again without new packages.

**Decision.**

1. Add Border to Image, Transparent Background Maker and Meme Maker use the shared image workspace (ADR-062). The meme maker takes the visitor's picture only, with no templates.
2. The transparent background tool removes one plain color. It does not recognize people or objects, and the page says so.
3. ZIP File Maker compresses with the browser's `CompressionStream` and writes the file with the ZIP writer of the image tools, which now takes compressed entries.

## ADR-110 Video tools and audio extraction without a video library — Accepted (founder, 2026-12-26)

**Context.** The third batch of the list behind ADR-108: extract audio, and mute, trim, resize and compress video, each with its own page. No new packages.

**Decision.**

1. Audio is read with `decodeAudioData` and written as WAV.
2. The video tools play the file, draw it on a canvas and record it with `MediaRecorder`, in MP4 where the browser can and WebM otherwise. It takes as long as the video and pauses while the tab is hidden. The pages say so.
3. One workspace serves the four video pages.


## ADR-111 Plainer image and diagram workspaces — Accepted (founder, 2026-12-27)

**Context.** The founder found the tool pages machine-made and hard to use, and approved mockups for the image tools and the JSON Visualizer.

**Decision.**

1. Image tools show the picture or a drop box beside one column: the result in words, one main button, then the settings.
2. Image Compressor asks "How small?" with four described choices. A size in KB is asked only for "Under a size I choose".
3. JSON Visualizer draws on a dotted canvas with the search box and zoom controls on it, keeps the three downloads under "Save picture", and can hide the data panel on wide screens.
4. Text tools keep every setting in one row above the two editors. The input header has Paste, Open a file, Sample, Clear and an Edit menu. The output has a More menu (Find, Wrap, Enlarge, Open in), Download and Copy as the main button. JSON Formatter can also show its result as a tree.
5. A tool and its settings are one joined card. In the image tools the settings sit on the right with and without images.
6. One primary action per state. The process button comes first in the text tools' top row and is primary once there is input. Text, Tree, More, Download and Copy appear with a result, Clear with input, Reset when a setting differs from its default. Copy is secondary and sits with the result on every screen size.
7. An empty text output says what will appear there and how to start. On phones, Image Compressor shows its four size choices on the page instead of behind a button.

## ADR-112 A tidier homepage before release — Accepted (founder, 2026-12-27)

**Context.** A review of the preview homepage found the five tools under the search shown again in "Our picks" and a long list of picks on phones. The founder asked to fix the issues.

**Decision.**

1. The row of quick links under the search is gone. This replaces point 2 of ADR-107.
2. The H1, page title, search description and structured data stay as they are (founder: nothing may break for SEO or AEO).
3. Below 640 px "Our picks" shows the first ten tools. The other ten stay in the page and in the list of all tools. The tabs show all their tools.

## ADR-113 PDF, video and audio tools in the one-card layout — Accepted (delegated by the founder, 2026-12-28)

**Context.** The founder asked for ADR-111 in every tool. PDF, video, GIF and audio tools still had an action bar above separate boxes, and their settings appeared or moved when a file arrived.

**Decision.**

1. `FileStudio.tsx` draws the card for 19 PDF tools (Images to PDF included), the four video tools, Video to GIF, GIF Compressor, Audio Cutter and Extract Audio from Video.
2. One main button for each state: in the video tools it is first the action, then Cancel, then Download.
3. Tools that need a page (Organize, Crop, Sign, Redact) show their buttons before a file is there, switched off with the reason.
4. On phones the settings come before the pages. This differs from the image tools, where they follow the picture, because a list of pages can be very long.
5. Names of controls, page texts and search data stay as they are.

**Not changed yet.** HEIC to JPG, GIF Maker, the collage and join tools, and the image editors with boxes.

## ADR-114 A category for video and audio tools — Accepted (founder, 2026-12-28)

**Context.** Six video and audio tools were listed under Generators, where nobody looks for them.

**Decision.**

1. New category "Video Tools" at `/video-tools`, following ADR-019. The address is permanent. The tools keep their own addresses.
2. The homepage has a Video tab between Images and JSON.
3. The About page links to all tools in one line and no longer repeats the category grid.

## ADR-115 The name stays "CodeDataTools", one word — Accepted (founder, 2026-12-28)

**Context.** Google showed the address above results instead of the site name. The name written as three words was tried on the preview. The founder compared the two and asked for a decision based on how competitors write theirs.

**Decision.** The logo, page titles and page text keep "CodeDataTools". Structured data gives "Code Data Tools" as `alternateName`.

## ADR-116 Tool pages use the screen: fitted editors, compare views, pictures in lists — Accepted (founder, 2026-12-28)

**Context.** The founder passed on an outside design review and asked to check it and make the changes that are needed, help visitors use the tools and keep search rules. Several of its points were already true of the site. On a 1366 × 650 laptop the status bar of a text tool was below the screen, and the compare tools had no Paste button.

**Decision.**

1. From 1024 px the editors take their height from the screen (`.cdt-editor-h`, `.cdt-compare-h`), between about 300 and 640 px, instead of a fixed height.
2. On a tool page the star and Share stand beside the H1, so the tool starts higher on phones.
3. Compare tools have Paste and "Open a file" like the other text tools. Changed text is marked more strongly, and changed lines have a colored edge. Text Diff can show lines side by side or unified. A result asked for with the button is scrolled into view when it would start low on the screen.
4. Image tools that show a result also offer "Before / after" with a divider, when both pictures have the same proportions.
5. Tool pictures (ADR-105) also stand beside names on `/tools`, on category pages and under "Related tools". This replaces "no icons in rows" of ADR-077.

**Not taken from the review.** Folding the documentation away: it is already below the tool, and FAQ answers stay in view (ADR-077). A "why us" strip, card grids and extra badges (DESIGN.md §2 and §5.0).

**Consequences.** Addresses, titles, H1s, descriptions, structured data and page text do not change.

## ADR-117 Folded documentation, a stronger main button and a result strip — Accepted (founder, 2026-12-28)

**Context.** A second outside review of the preview found the main button understated, the Sample hard to see, the result line subtle and the long text below each tool competing with the tool. The founder passed it on to be done.

**Decision.**
1. Below a tool, "what it does" and "how to use it" stay in view. Examples; options, limits and details; and the questions are three `<details>`, closed at first. All text stays in the HTML. A link to a heading inside, such as "Limits and privacy", opens the part. This replaces "FAQ answers are always in view" of ADR-077.
2. On wide screens the main button of a tool is 44 px high with larger text. Empty result panels offer "Try an example", and the Sample button of the compare tools is tinted.
3. After a result the status bar turns green with larger text. The difference count of the compare tools is larger.
4. On wide screens no taller than 800 px, tool pages start higher so that the whole card is in view.

**Alternatives.** Tabs for the documentation would hide the headings from a reader who scrolls.

**Consequences.** Addresses, titles, descriptions, headings and structured data do not change.

## ADR-118 Findings of a review of every tool page — Accepted (founder, 2026-12-28)

**Context.** The founder asked for our own design review of all tool pages at laptop and phone size.

**Decision.**
1. With nothing to work on, the main button is tinted, not grey.
2. Every empty result panel offers "Try an example", also reports and drawn views.
3. The empty box of the picture tools and the ZIP maker has a "Browse" button. It is for the pointer; keyboards use the toolbar button.
4. Beside a long column of settings, the empty box stays short enough for its button to be in view.
5. The finished result line of the file tools is tinted like the status bar.
6. On tall screens the editors may grow to 760 px. On phones the "More" menu of a result is named.


## ADR-119 Many settings stand beside the work, not above it — Accepted (founder, 2026-12-28)

**Context.** The founder sent a picture of Chart Maker: eight settings in loose rows above the editors pushed the chart off a laptop screen, and the hint in the empty editor was cut off. They asked for every tool to be checked.

**Decision.**
1. From 1024 px a text tool with four or more settings shows them in a panel beside the editors, which then share the width equally. This replaces the part of ADR-111 that put all settings of text tools above the editors.
2. Chart and diagram editors are as tall as the screen allows. A chart is drawn first and its download buttons stand below it; on wide screens it shrinks to the column, on phones it scrolls sideways and says so.
3. A long hint in an empty editor wraps.
4. On phones the buttons and switches of the compare tools line up in two columns.

**Consequences.** Addresses, titles, headings, structured data and page text do not change.

## ADR-120 Larger files, and no messages about limits that the tool can handle — Accepted (founder, 2026-12-29: "we have to work on limits, and error message. also file upload limit is 10mb only")
**Context.** Opening a 2 MB CSV in CSV to SQL showed a warning that live updates were off, a note that colors were off, and "too long to show here" in place of the result. The limits came from early estimates; measurements (`docs/TESTING.md §88`) show that engines and editor handle much more.
**Decision.**
1. Input limits: 50 MB for JSON Formatter, Minifier, Validator, Escape and Unescape, CSV to SQL, CSV to JSON, CSV Viewer, JSON Lines Viewer, Remove Duplicate Lines, Hash Generator and the Base64, URL and HTML entity tools; 100 MB for CSV Splitter; 25 MB for the converters and formatters that build a whole tree in memory; 10 MB for YAML and HTML Viewer. Text Diff, SVG, charts, Mermaid, JWT and Regex Tester keep theirs, because drawing or comparing is the bottleneck there. Output stops at 200 MB, value counts at 5 million (YAML and JSON Diff: 1 million) and the time at 120 s (JSON Schema Validator: 15 s, because a pattern in a schema can run without end); **Cancel** works throughout.
2. The size limit for live updates applies to typing only. A text that is opened, pasted or received, and a changed setting, always start one run. Typing in a text above 5, 2 or 1 MB waits for the button, and one line says so, only while the result is out of date.
3. The whole result is shown up to 100 million characters. Above that the start is shown, with a line that Copy and Download give all of it. Colors and undo work up to 50 million characters.
4. CSV Viewer and JSON Lines Viewer name a file above 1 MB instead of putting it in a text box.
5. Sizes are written in MB of 1,000,000 bytes, as macOS, phones, disks and most upload forms do, and as the PDF and image tools here already did. This replaces the KiB/MiB of `TOOLS.md` M10.
6. A message about a file that is too large names both sizes and stays until the next action. It has no line number, "Jump to line" or "Try again", because none of them helps.
**Consequences.** Near the limits a run can need 1 to 2 GB of memory. A phone may stop it; the page then says that the input may need more memory than the device has. JSON results above 100 MB are rare, so point 3 is seldom seen.

## ADR-121 Tools start sooner — Accepted (founder, 2026-12-29: "our tools feels slow, when we land on page it takes few seconds to load the editor")
**Context.** A tool page showed "Loading workspace…" while the browser found the code in six steps: page script, shared code, React, the tool, the editor. In Chrome with an extension that may talk to pages, the tool also waited up to one second for an answer of our extension (ADR-100).
**Decision.**
1. The build writes a `modulepreload` link for every script a tool needs at the start into the `<head>` of its page (`integrations/tool-preloads.mjs`). The links have low priority, so page text and styles still come first. A tool without a known script stops the build.
2. The tool starts without the extension's answer. A selected text that arrives later starts the tool again with that text.
3. The word "Loading" is visible only after 1.5 seconds. Before that the empty frame of the tool is enough.
**Consequences.** Each tool page has about 30 more links in its head. Measurements are in `docs/TESTING.md §89`.

## ADR-122 Every control of a tool fits a laptop screen — Accepted (founder, 2026-12-30: "majority of tool features are hidden under the scroll")
**Context.** On a 1366 × 768 laptop at 100 % about 637 px of the page are visible. With the sample open, 48 of 176 tools had something below that line, among them the size limit of Image Compressor. A visitor did not find how to open another image.
**Decision.**
1. The tool card fits the window; pictures, charts and editors shrink to the room that is left. A test opens every published tool at that size and fails if a control is below. Lists of results are the exception.
2. A value of one's own comes first, common values are buttons, and "Choose another …" stands beside Download.
3. H1 and description share one line on wide screens. Markup and words of the page stay.
4. Settings of charts are in tabs and can be hidden. The engine then draws the chart twice (`screen`): once for the page and once in the chosen shape for downloads, so a file does not depend on the window.
5. Buttons with different jobs have different colours. Choices explain themselves on hover and focus.
6. The sample of the image tools is a photo from `public/examples/photos/`. Tools start with different ones. It is loaded from our own host when somebody asks for it; without a connection a drawn picture takes its place.
**Alternatives.** A smaller page zoom would make text hard to read. A sticky bar with the main button would still hide the settings.
**Consequences.** Addresses, titles, headings and structured data do not change. Help texts use the new names of the settings. The photos are CC0; sources are in `docs/SAMPLE_PHOTOS.md`.

## ADR-123 Big screens: no holes in the settings column — Accepted (founder, 2026-12-31: "on bigger sizes it show to much gap", "check for all tools, improve ui/ux accross all sites")
**Context.** ADR-122 fitted the tools to a laptop. On a 1920 × 919 window the settings column of 38 image, PDF and video tools then had 260 to 640 px of nothing between the settings and Clear, and 23 text and chart tools had 340 to 440 px of nothing below their settings.
**Decision.**
1. Clear follows the settings directly. The room below lists up to ten tools that can go on with the file, as many as fit (a CSS container query); "Open in another tool" below them keeps the whole list. Text tools with a side panel show the same list for their result.
2. From 1024 × 840 px the explanation of a setting is in view below it instead of behind the info button (`useRoomy`).
3. The video tools hand their file on too: Compress, Trim, Resize and Mute Video give and take videos, Video to GIF and Extract Audio take them. Split PDF hands on its file when it makes only one.
4. Charts stand at the top of their panel on such screens, with the table of values open below.
5. HEIC to JPG and QR Code Scanner use the same card as the other file tools. A new choice of JPG or PNG converts the photos again.
6. Tools for sounds and QR codes have a lower card, because nothing in them would fill a tall one.
**Alternatives.** A lower card on every tool would make pictures and pages smaller than the screen allows.
**Consequences.** Addresses, titles, headings and structured data do not change. The start page, All Tools, categories and guides were looked at on a phone, a laptop and a big screen and stay as they are; All Tools keeps no jump list (ADR-077).

## ADR-124 One calm look for every tool, and a sample in each — Accepted (founder, 2026-12-31: "You can treat these screens as the locked reference", "implement and deploy all changes")
**Context.** On the preview of ADR-123 the list of next tools vanished when another quality was chosen, because the Reset row took its room, and buttons had different heights. The founder then reviewed screens in five rounds before anything was built for release.
**Decision.**
1. The settings panel has a fixed head with Reset and Hide. Nothing below it moves.
2. Empty file tools share one height and one order: hint, main button, sample, privacy line. The "Browse" button of ADR-118 goes; the main button is in the middle now.
3. Every file tool has a sample. Videos, a sound, a GIF, a HEIC photo and a QR code are in `public/examples/files/` and are loaded from our own host when somebody asks for them.
4. The privacy line is "No upload. Stays on your device." on every tool.
5. Collage Maker, Merge Images, Split Image and GIF Maker have their settings at the side. More images can be dropped below the list; on phones the main buttons stay in view.
6. Compress Video takes its limit like the other compressors: a field with common values below it.
7. The homepage shows six tools per category, a "Your tools" tab from the favorites and the history of this browser, and a strip that explains how to check that nothing is uploaded.
8. Share copies the link on a computer and opens the share sheet on a phone. It still passes on the address only, as the Privacy Policy says.
**Alternatives.** Counters of users, "popular this week" and ratings were suggested in the reviews. We have no data for them, so they are not shown.
**Consequences.** Addresses, titles, H1, descriptions and structured data do not change. The first visit stays as light as before: samples load on request.

## ADR-125 Last-changed dates return to the sitemap — Accepted (founder, 2026-12-31)

**Context.** The site was about a week old in Search Console and many pages were crawled but not indexed. Many pages had changed since Google first fetched them, and the sitemap (ADR-072) did not say which.

**Decision.** Tool, guide and site page entries carry `<lastmod>`, taken from the date each page already records. Home, directory and category pages record none and carry none. Tool and guide dates were set from git history on 2026-12-31. `changefreq` and `priority` stay out. This replaces the `<loc>`-only rule of ADR-072; its grouping and order stay.

**Consequences.** A page change must move its date in the same commit, or the date stops being true. A date that moves without a real change is just as wrong. Source: [Google, build a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap?hl=en).

## ADR-126 Counting when a tool gives a result — Accepted (founder, 2026-12-31: "Yes, on the preview first", then "Looks fine you can deploy" after reading the changed Privacy text)

**Context.** Google Analytics reports page visits (ADR-066). A visit does not show whether the tool worked for the visitor, so we cannot tell which tools help and which need work.

**Decision.**
1. One new event, `tool_result`, with the ID of the tool and the canonical address of its page. No input, result, file name, size, setting or error.
2. It is sent when a result is copied or downloaded with the tool's own button, or passed on to another tool. For the tools in `RESULT_ON_PAGE_TOOL_IDS`, whose answer is read on the page, it is enough that the visitor's own input gave a result.
3. Our samples do not count. A tool counts once each time it is opened.
4. The rules of ADR-066 stay: production host only, after consent where it is required, off after a no, never on the tools in `NO_ANALYTICS_TOOL_IDS`.
5. Copying and downloading go through `src/workspace/deliver.ts`, so a new tool is counted without extra work. A test stops a workspace from going around it.
6. Nothing new is stored in the browser. Return visits can be read from the cohort report in Google Analytics.

**Alternatives.** Google's enhanced measurement can report downloads and forms by itself, but it sends file names and link addresses. A date of first use in the browser would answer the same question as the cohort report and would be one more thing to store.

**Consequences.** The figures are too low: a result that is selected and copied with the keyboard is not seen, and neither is anyone who declined. A tool that opens with an example in it, such as a chart maker, counts when that example is downloaded. The Privacy Policy and the banner say that the name of the tool is sent.

## ADR-127 The answer is the biggest thing on the page — Accepted (founder, 2027-01-01: "Approve all, build them" on the drawn screens, then "deploy once ready")

**Context.** The founder found the calculators and small tools hard to use. A check of all 176 tools showed the same faults: the answer as small as every other row, a Calculate button although results are live, up to 15 Copy buttons, fields that do not apply, titles pushed under the buttons on eight phone pages, and a few tools whose result was below the screen or very small.

**Decision.**
1. Form tools are one card: what is typed on the left, the answer on the right, its first value large and the rest as facts. No Calculate button (Random Number keeps "Pick again"). Download JSON is gone from these tools; Copy all stays.
2. A field shows only when it applies. Dates are typed as day, month and year. Short choices are buttons.
3. Where a picture explains the answer, the tool draws one: age, password strength, Roman parts, ratio frames, city hours, permission boxes, the ASCII grid.
4. Text that becomes something to look at (Mermaid, CSV, JSONL, Base64 to PDF, Markdown to PDF, Text to PDF) is one card with the text left and the result right (`DocCard`). PDF previews draw the real file with pdf.js.
5. The image list tools use short file chips, which leaves the height to the result.
6. Signature Maker: every line counts at once, so "Use signature" is gone; red ink and three thicknesses are new.

**Alternatives.** A separate design for each of the 21 form tools would have cost far more to keep alike.

**Consequences.** Data saved as JSON from these tools needs Copy all instead. CSV downloads from the two viewers put an apostrophe before a cell a spreadsheet would run as a formula. Supersedes the layouts these tools had under ADR-124 only; its other rules stay.

**Follow-up, 2027-01-01.** Mermaid zoom, Enlarge, Copy picture, Sample and Clear, and the paper size of Markdown to PDF (an `@page` rule in a constructed style sheet, which the content policy allows; Safari keeps its own choice) were on the drawn screens and came after the first release. The phone title rule of the first release did not work, because `Button` dropped attributes on links; it does now.

## ADR-128 Help new visitors finish a job — Accepted (founder, 2027-01-01: "Appove all 5", after screens)
**Context.** A review found the site strong for people who know which tool they need and weak for new visitors. On the live site "fix broken json" and "sign a document" found nothing, an error never named the tool that repairs it, the next tools were hidden in a menu, and on a phone the Compare button of JSON Diff left the screen at the second editor.
**Decision.**
1. Search knows everyday words for a job (`src/search/tasks.ts`). A conversion asked in one direction does not put the other direction first. With nothing typed and no history it offers common jobs; with no match it offers groups of tools.
2. Under an error in a JSON tool, "Repair it" appears when JSON Repair can repair the text. CSV, XML or YAML in a JSON tool is named, with the tools that take it. The text goes along in memory (ADR-073).
3. A result shows up to three next tools under it; the menu keeps the full list.
4. The homepage headline is "Free Online Tools for PDF, Images, Data and Code", with one line on sign-up and files, a hint in the search field and a small photo beside "New here?".
5. JSON Diff on a phone shows Original or Changed, one at a time. The differences take the place of the other controls.
**Alternatives.** A row of links under the search field (removed by the founder in ADR-112), a privacy slogan or badge, usage counts and a tour.
**Consequences.** Changes the H1 of the homepage and its description; the title and addresses stay. The repair code loads only after an error.

## ADR-129 Homepage title and description match the page — Accepted (founder, 2027-01-01: "if it is okay for our seo and if it improves anything genuinely then deploy")
**Context.** The homepage title still said "Free Online Developer Tools" and its description named only developer jobs, while the headline (ADR-128) and the tools cover PDF, images, spreadsheets and video too. Sites that list the address copy the title and description.
**Decision.** The title is "Free PDF, Image, Excel and JSON Tools | CodeDataTools". The description is "Free online tools for PDF, images, Excel, CSV, JSON and code. No sign-up, and your files stay on your device." This replaces the parts of ADR-112 and ADR-128 that kept the old title.
**Consequences.** The headline, addresses and structured data types do not change. "Developer Tools" stays in the title of `/tools`. Search engines may take days to show the new text.

## ADR-130 Keep Wrangler at 4.176.0 for now — Accepted (agent, 2027-01-01)
**Context.** Since the update to Wrangler 4.177.0, every CI run had between 9 and 39 browser tests fail on a request with `net::ERR_TOO_MANY_RETRIES` from the local test server, and some failed twice and stopped the run. Runs on 4.176.0 had none.
**Decision.** Pin `wrangler` to 4.176.0, the version in use before. No test is skipped or changed.
**Consequences.** Try a newer Wrangler on a branch and read the CI log for `ERR_TOO_MANY_RETRIES` before merging it. The update is a development tool only; no site code changes.
