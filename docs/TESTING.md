# Testing and Acceptance

Authoritative for: test layers, tools, quality gates, performance measurement method and budgets. Release targets themselves: PRD.md §6 / ADR-014.

## 1. Principles
- Tests prove the claims made in docs and UI (AEO.md §3).
- Engines get the deepest testing; UI gets behaviour tests, not snapshot sprawl.
- A failing test is never skipped or weakened to pass CI (AGENTS R14). Quarantine requires an issue link and owner.

## 2. Tooling (ADR-021)
Vitest · fast-check · Playwright (Chromium, Firefox, WebKit; Pixel- and iPhone-class emulation) · `@axe-core/playwright` · Lighthouse CI (lab) · custom `scripts/check-seo.ts` and `scripts/check-links.ts` over `dist/`.

## 3. Commands (contract; created in T1.1)
| Command | Contents |
|---|---|
| `pnpm check` | `astro check` (type-checks `.astro` and `.ts`; plain `tsc` cannot resolve `.astro` imports — ADR-030) |
| `pnpm check:build` | Built-output gate: no dev pages, inline code, external resources, or pages/links for draft tools (`scripts/check-build.mjs`) |
| `pnpm check:seo` | SEO rules over the built `dist/` (`scripts/seo-rules.mjs`): titles, descriptions, canonicals, robots per environment, headings, internal links (broken/trailing-slash/.html/draft), JSON-LD validity and allowed types, sitemap ⇔ indexable pages, robots.txt, `_headers`, `_redirects`, static docs on published tool pages. Run after `pnpm build`; set `PUBLIC_SITE_ENV=production` to check a production build. CI runs both modes. Rules have positive/negative fixture tests (`tests/seo/`). |
| `pnpm test:e2e` | Builds, serves `dist/` with Wrangler (real routing, 404, `_headers` CSP) and runs Playwright (desktop 1280 + Pixel 7) with axe WCAG 2.2 A/AA checks in light and dark. Every test fails on CSP violations, page/console errors or third-party requests (`tests/e2e/fixtures.ts`). |
| `pnpm test:e2e:fixtures` | Discovery layouts with the dev-only full fixture catalogue (`/dev/preview/*`, served by `astro dev`): counts, grouping, related categories, 320–1440 px reflow, axe in light/dark, keyboard focus, screenshots to `test-results/fixture-shots/` |
| `pnpm bench:search` | Search ranking/index-size measurements on synthetic 40/217/500-tool catalogues (prints results; not part of `pnpm test`) |
| `pnpm check:registry` | Real-registry validation + catalogue oracle (`tests/registry/catalogue.test.ts`); fixtures-based rule tests run in `pnpm test` |
| `pnpm lint` | ESLint (typescript-eslint strict, astro recommended, innerHTML/outerHTML/insertAdjacentHTML/`set:html`/eval bans) + Prettier check. `jsx-a11y` deferred until islands exist and it supports ESLint 10 (ADR-029). |
| `pnpm test` | Vitest unit + integration (+ property tests with fixed seed in CI; random seed nightly) |
| `pnpm check:registry` | Registry validation (ARCHITECTURE.md §4.2) |
| `pnpm build` | Production static build |
| `pnpm check:seo` | SEO.md §10 rules + link check on `dist/` |
| `pnpm test:e2e` | Playwright incl. axe on built site (`astro preview` or wrangler dev) |
| `pnpm test:e2e:extension` | The browser extension with the built site (§75) |
| `pnpm lhci` | Lighthouse gate on five representative URLs of a production build in `dist/` (`scripts/lighthouse.mjs`, §6). Build with `PUBLIC_SITE_ENV=production` first |

## 4. Test layers

### 4.1 Unit
- Engines: full matrices in TOOLS.md (JSON Minifier §5.7).
- `lib/`: storage (corrupt values, quota errors, private mode), byte counter, search ranker (alias cases from Stitch palette: "compress json" → JSON Minifier first), registry selectors.
- `seo/`: meta and JSON-LD builders.

### 4.2 Integration
- Registry validation against fixtures with deliberate errors (duplicate slug, broken reference, draft linked from published, reserved path collision).
- Workspace controller: staleness, revision ordering (late results discarded), debounce, cancel, worker fallback; run in Vitest with a fake runner.
- Content collection schema: every published tool has valid content; example outputs regenerated equal stored generated data.

### 4.3 End-to-end (Playwright, against built output)
Per published tool (generated from registry): page loads, H1 present, process valid sample, invalid input shows error with location, empty state, copy (clipboard permission granted in test context) and download contents, stale output disables copy, keyboard-only run, mobile viewport tab behaviour.
Global: theme toggle persists and no flash (check `html.dark` before first paint via script order), command palette keyboard flow and focus return, favorites/recents persistence and clearing, 404 returns status 404 (wrangler dev), directory filters without JS (JS disabled project).

### 4.4 Security tests
- Payload corpus: `<script>`/`<img onerror>` strings as input to every tool → appear as text, no DOM injection (assert no new script/img elements, no dialogs).
- `__proto__`/`constructor.prototype` payloads for object-building engines → `Object.prototype` unchanged.
- XML/YAML bombs → bounded time/memory, error message.
- ReDoS patterns in Regex Tester → timeout message, page remains responsive.
- CSP: listen for `securitypolicyviolation`; any event fails the test.
- Network: during tool use, assert zero requests except same-origin static assets (Playwright request interception) — enforces SECURITY.md §2.
- `pnpm audit --prod` (fail on high/critical), lockfile integrity, Actions pinned by SHA (lint).

### 4.5 Large-input & performance-correctness
Fixture generators (not committed): 1/10/50 MB JSON, 100k depth, 10 MB single string. Assert: worker path taken above threshold, progress events, cancel works, UI thread long tasks stay within budget (Playwright `PerformanceObserver` for long tasks), memory errors handled. Benchmarks (T2.4) run separately and produce the ADR-010 numbers; they are **not** pass/fail tests.

### 4.6 Accessibility
Automated: axe on every page type and every workspace state (empty, valid, invalid, stale, processing, palette open, mobile tabs) in light and dark → 0 serious/critical violations.
Manual (each release, documented checklist in PR): keyboard-only full flows; NVDA + Firefox and VoiceOver + Safari (macOS/iOS) for workspace status announcements, error banner, palette combobox, tabs; 200 % and 400 % zoom/reflow at 320 CSS px; Windows high-contrast/forced-colors; `prefers-reduced-motion`; target sizes; contrast of any new token pairs (DESIGN.md §6.1).

### 4.7 SEO tests
`pnpm check:seo` (SEO.md §10), sitemap ↔ pages equivalence, robots per environment, redirect table checks, JSON-LD shape tests, Lighthouse SEO = 100 on indexable page types.

### 4.8 Browser compatibility
Support target: last 2 major versions of Chrome, Edge, Firefox, Safari (macOS/iOS), Samsung Internet; documented in README once set. Features needing checks: Clipboard API (Safari/Firefox permission differences), `Intl.Segmenter` (Word Counter), `crypto.randomUUID`, module workers, `showSaveFilePicker` **not** used (Blob download only). E2E runs on all three Playwright engines; real-device spot checks on iOS Safari before release.

### 4.9 Regression
Every fixed bug gets a failing test first. JSONTestSuite and corpora run on every PR.

## 5. Visual fidelity
Playwright screenshots of the pages corresponding to Stitch screens 1–12 at 1280 and 390 px, light/dark, reviewed manually against Stitch exports (requires screenshots exported from Stitch — DESIGN.md §1). Visual diffs are review aids, not hard gates (font rendering differs across OSes).

## 6. Performance measurement
**Lab config (documented, reproducible):** `pnpm lhci` (Lighthouse `13.9.1`, ADR-047), mobile preset (simulated throttling as Lighthouse default), 3 runs median, against a production build served by `wrangler dev`. Gates: Performance ≥ 95, Accessibility, Best Practices and SEO = 100, LCP ≤ 2.5 s, CLS ≤ 0.1. Only a run without a measurement is repeated, never a low score. URLs: `/`, `/tools`, `/json-tools`, `/json-minifier`, one guide. Record Lighthouse version in results.

**Budgets (gzip, proposals — confirmed or revised with recorded numbers after the T1.6 spike; never silently loosened):**
| Page type | Initial JS | CSS | Deferred (after first paint / on interaction) |
|---|---|---|---|
| Home, directory, category, guide | ≤ 30 KB if Preact; with React the framework runtime alone may exceed this — budget set from spike data | ≤ 20 KB | Palette + search index on open |
| JSON Minifier (reference tool) | ≤ 60 KB (Preact) / spike-derived (React), excluding editor + engine | ≤ 25 KB | CodeMirror + engine chunk: budget recorded after T2.5; must not block LCP element (H1/description) |
| Complex tool pages (formatters using Prettier, diff, XML) | Same initial budget as above | ≤ 25 KB | Tool library chunk loaded on page load *after* first paint; size recorded per tool; tools whose library makes INP > 200 ms in lab are not published |
Fonts: ≤ 2 preloaded files on any page.

**Two kinds of performance, measured separately:** (1) *page-load* — LCP/CLS/TBT in Lighthouse, CWV in the field; (2) *tool performance* — time to interactive editor, processing time per input size (benchmark script, T2.4), main-thread long tasks during processing. A page can score 95+ while processing is slow; both are reported.

**Field:** once traffic exists, CrUX/Search Console CWV at p75 (ADR-014). Lab ≠ field; both reported.

**With vs without ads:** when ads are enabled (R3), run the same suite twice (`ads.enabled=false/true`) and publish both results in the release notes; ads must not push CLS above 0.1.

## 7. CI gates
The GitHub Actions workflow (`.github/workflows/ci.yml`) splits PR verification from the full multi-engine matrix so PR turnaround stays fast without sacrificing regression coverage:

- **`verify` (every PR + push to `main`):** frozen install on Node `24.24.0` (`.node-version`), production dependency audit (`high+`), `pnpm check`, `pnpm lint`, `pnpm check:registry`, `pnpm test` (with `tests/setup/astro-content-sync.ts` ensuring clean-checkout Astro content sync), preview & production `pnpm build` + `check:build` + `check:seo`, and Chromium `test:e2e` (built routes under Wrangler with CSP & axe).
- **`tools-e2e` (same triggers, runs beside `verify` as two jobs):** each builds `dist-fixtures/` and tests on Chromium desktop/mobile. `workspace` runs the shared workspace E2E for every implemented tool (`playwright.workspace.config.ts`); `tools` runs the per-tool suites one group at a time and reports every group that fails.
- **`cross-browser` (`push` to `main`, daily cron, and `workflow_dispatch`; skipped on PRs; one job per browser):** installs Playwright Firefox or WebKit and runs `firefox`, `webkit` (Desktop Safari), and `mobile` (iPhone 13 emulation) for Minifier, Formatter, all 12 JSON tools, and all 6 XML/SQL tools against `dist-fixtures/`. Keeping Firefox/WebKit off PRs avoids ~1 GB browser binary installs and ~8–12 min of serialized multi-engine runs per PR commit while catching WebKit/Firefox regressions automatically on `main` and nightly runs.
- **`lighthouse` (same triggers as `cross-browser`):** production build and `pnpm lhci` (§6).
- **`deploy.yml` (started by hand only):** refuses commits without a green `ci.yml` run, then runs `pnpm check:live` on the deployed host and, on preview, `tests/e2e` with `E2E_BASE_URL` (DEPLOYMENT.md §5). First preview, 2026-12-22 (`1c6ff59`): `check:live` passed, `56` of `74` browser tests passed. The other `18` failed only because the guard expected `404 (Not Found)`, and HTTP/2 sends no reason phrase. The guard now accepts both, and all `74` passed on the second preview (`d6aec0e`).
- **On-demand gated suites:** heavy 4× CPU-throttled CDP benchmarks (`limits.spec.ts`, `viewer-bench.spec.ts` via `CDT_VIEWER_BENCH=1`), `bench:search`, visual screenshot sweeps (`CDT_SHOTS=1` / `CDT_AUDIT_13G=1`).

PR (required target architecture): check, lint, test, check:registry, build, check:seo, e2e for **changed tools + global smoke pages** (Chromium + mobile emulation), axe on the same set, audit, bundle-size report. Main/nightly: full E2E for all published tools on Chromium/Firefox/WebKit, property tests with random seed, Lighthouse CI, external reference link check (non-blocking report). This split keeps PR time flat as the catalogue grows (ARCHITECTURE.md §11).

## 8. Requirement → test matrix (release-blocking status)
| Requirement | Scope | Method | Expected result | Blocks release? |
|---|---|---|---|---|
| Processing correctness | Every engine | Unit fixtures from specs (RFCs, JSONTestSuite, WHATWG entities, RFC 4648 vectors…) — fixtures independent of our implementation | All pass | Yes |
| Invariants | Engines with invariants | fast-check properties (fixed seed in PR, random nightly) | All pass; failing seeds become regression fixtures | Yes |
| Malformed input | Every engine | Unit: each error code with exact line/col | Correct code + location, no exception | Yes |
| Unicode | Text-processing engines | Unit: BOM, astral chars, surrogates, CJK, invalid UTF-8 files | Defined behaviour per tool card | Yes |
| Large files / exhaustion | Tools with worker path | E2E with generated fixtures; long-task observer | Worker used above threshold; UI responsive; clear limit errors | Yes |
| Error reporting UX | Workspace | E2E + manual SR | Banner announced, jump works | Yes |
| Cancellation & stale output | Workspace | Integration (fake runner) + E2E | TOOLS.md §5.5a contract | Yes |
| Mobile behaviour | Tool + global pages | Playwright mobile emulation + iOS Safari spot check | Tabs, drawer, no horizontal scroll at 320 px | Yes (emulation); spot check before production launch |
| Cross-browser | All published | Nightly 3-engine E2E | Pass | Yes for production launch |
| Accessibility (automated) | All page types/states | axe | 0 serious/critical | Yes |
| Accessibility (manual) | Templates + palette + nav | Checklist §4.6 | Checklist signed in PR | Yes for production launch |
| Security | All tools | §4.4 payloads, CSP listener, network assertion, audit | No injection, no violations, no external requests, no high/critical vulns | Yes |
| SEO | All built pages | `check:seo` | 0 errors | Yes |
| Build output | `dist/` | Draft-exclusion, count, inline-code and bundle checks | Pass | Yes |
| Deployment regression | Preview + production | Post-deploy smoke (status codes, headers, 404, redirects) | Pass | Yes (production deploy rolls back on failure) |
| Performance (lab) | 5 representative URLs | Lighthouse CI §6 | ≥95 perf, 100 SEO (no ads) | Yes for production launch |
| Performance (field) | Production | CrUX/Search Console | ADR-014 thresholds | No (monitored; triggers work) |

Tests that only assert mocked return values or unreviewed snapshots do not satisfy any row (AGENTS R15).

## 9. Manual checks before launch (RISKS T28, T29)
Prompt 22 automated what a browser can emulate: 320 px reflow (400 % zoom), text spacing, forced colors, keyboard focus and target sizes (`tests/e2e-workspace/accessibility.spec.ts`). The checks below need real devices and people. They block the production launch, not development.

**iPhone, Safari** (about 10 minutes, on `/json-minifier` and `/json-diff`):
- [ ] Tap Sample, then the main button. The output tab opens and Copy puts the result on the clipboard.
- [ ] Type in the editor with the on-screen keyboard. The cursor stays visible and the page does not zoom in.
- [ ] Upload a file from Files, then Download the result.
- [ ] Open and close the menu, search and Options. Switch the theme. Rotate the phone.

**Screen reader** (NVDA + Firefox on Windows, VoiceOver + Safari on macOS or iOS, about 20 minutes each):
- [ ] Landmarks, headings and the skip link are announced on `/` and `/json-minifier`.
- [ ] The theme button, menu button and search results announce their name, state and selection.
- [ ] After Sample and the main button, "Valid JSON" is announced. After Copy, "Copied the output to the clipboard." is announced.
- [ ] After breaking the input, the error with line and column is announced, and Jump moves to that line.
- [ ] Tab leaves the editor. In `/json-viewer` the arrow keys read level, name and expanded or collapsed.

**Windows contrast theme:** repeat one tool page with a real theme (Settings → Accessibility → Contrast themes); Chromium emulation is covered.

**Results:** the founder reported the iPhone and screen reader checks done on 2026-12-22, without device or version details. They were done while 12 tools were published. The Windows contrast theme check is not reported yet.

## 10. Search benchmark (`pnpm bench:search`, Prompt 09)
Synthetic catalogues = the 40 fixture tools repeated with unique names (real field lengths); 12 representative queries × 200 runs after warm-up; Node v24.14.0, Windows x64, Intel i7-9700 (8 cores). Measured 2026-12-15:

| Tools | prepare | query median | p95 | max | index raw / gzip |
|---|---|---|---|---|---|
| 40 | 0.73 ms | 0.019 ms | 0.068 ms | 0.87 ms | 17.8 / 5.6 KB |
| 217 | 2.17 ms | 0.119 ms | 1.18 ms | 2.19 ms | 62.0 / 7.7 KB |
| 500 | 3.20 ms | 0.373 ms | 3.52 ms | 5.68 ms | 132.9 / 10.7 KB |

(An earlier run showed a 76 ms max outlier at 500 tools, attributed to GC/scheduling; medians and p95 were stable.) Not browser or mobile numbers — see RISKS T36.

Client JavaScript (gzip, production build, Prompt 09): homepage initial ≈ 6 KB (theme 0.5, menu 0.4, toggle 0.55, palette trigger + favorites 1.7, shared DOM/search 1.9, home sections 0.75, index loader 0.2); /tools initial ≈ 6.2 KB (directory 1.0 instead of home sections); first palette open adds 2.0 KB + the index JSON (5.6 KB gzip at 40 tools). No React runtime on any page.

## 11. Workspace suite (`pnpm test:e2e:workspace`, Prompt 10)
Builds the fixture site into `dist-fixtures` (`PUBLIC_CDT_FIXTURES=1`), serves it with Wrangler and production headers, runs desktop + mobile: all workspace states, delayed-response and cancellation races, stale-output export blocking, timeout/crash/throw recovery, upload (BOM, invalid UTF-8, oversize), clipboard failure, theme sync, tabs, splitter, ad slot placement, privacy (no storage/requests with content), CSP, axe light/dark. Unit tests: `tests/unit/workspace-*.test.ts`. Measurements: `CDT_PERF=1` (perf.spec.ts); screenshots: `CDT_SHOTS=1` (shots.spec.ts). The discovery fixture suite starts its own foreground Astro server on port 4398 using `--ignore-lock`. Playwright owns that instance and refuses to reuse an occupied test port.

## 12. JSON Minifier candidate

Run `pnpm test:e2e:minifier` after installing Playwright Chromium, Firefox and WebKit. The isolated fixture build serves the real slug with Wrangler over loopback HTTPS. The TLS exception in Playwright is for Wrangler's local certificate. Production headers and the CSP monitor are active. Chromium captures the visual references because Playwright's WebKit screenshot preparation injects an inline style. WebKit still runs the interaction, shadow editor, worker and axe checks.

The byte-preserving JSONTestSuite corpus at revision `1ef36fa01286573e846ac449e8683f8833c5b26a` covers 95 required accepts, 188 required rejections and 35 implementation-dependent cases. Expected outcomes for each file are encoded in the engine suite. The deterministic generator checks 800 whitespace and token combinations.

Three scanner runs per size in Chromium with 4× CPU throttling used arrays of short objects containing duplicate names and exponent-form numbers. Invalid documents ended in a mismatched closing delimiter. Times below are median milliseconds, excluding upload, editor rendering and worker transfer.

| Size | Valid | Malformed |
|---|---:|---:|
| 1 KiB | 1 | 1 |
| 256 KiB | 22 | 26 |
| 1 MiB | 86 | 116 |
| 5 MiB | 482 | 561 |
| 10 MiB | 984 | 1079 |
| 20 MiB | 1975 | 2336 |

The separate browser benchmark (`tests/e2e-minifier/limits.spec.ts`) uploads arrays of string records under 4× CPU-throttled Chromium, processes each document and resets the workspace. Baseline JS heap was 3.15 MB (`3,151,292` B); measurements (single run per size/state, 2026-12-16):

| Size | Valid wall / drift | Valid heap (used → after reset) | Invalid wall / drift | Invalid heap (used → after reset) |
|---|---:|---:|---:|---:|
| 1 KiB | 84 ms / 85 ms | 4.6 → 5.1 MB | 23 ms / 21 ms | 5.4 → 5.7 MB |
| 256 KiB | 75 ms / 78 ms | 6.4 → 6.7 MB | 39 ms / 36 ms | 7.2 → 7.4 MB |
| 1 MiB | 162 ms / 98 ms | 8.4 → 8.5 MB | 132 ms / 33 ms | 8.7 → 8.8 MB |
| 5 MiB | 325 ms / 171 ms | 14.5 → 14.6 MB | 258 ms / 86 ms | 14.9 → 15.0 MB |
| 10 MiB | 496 ms / 236 ms | 26.0 → 26.1 MB | 432 ms / 173 ms | 26.6 → 26.7 MB |
| 20 MiB | 856 ms / 430 ms | 48.5 → 48.6 MB | 746 ms / 333 ms | 49.3 → 49.4 MB |

The 30 s worker timeout is a recovery ceiling. Compare measurements within the same browser profile.

## 13. Prompt 12 audit & reproducible performance baseline (2026-12-16)
Audited the reference implementation before preview publication of `json-minifier` and guides `json-minification` / `fix-invalid-json` (39 remaining tools kept as `draft`):

- **20 MiB main-thread bottleneck fixes:** Added a fast ASCII regex check in `utf8ByteLength`, decoded uploads with native `TextDecoder('utf-8', { fatal: true })` before falling back to `firstInvalidUtf8Offset`, skipped duplicate size validation on already-checked file uploads, and built flat chunk-joined strings in the scanner worker. Under 4× CPU-throttled Chromium (`limits.spec.ts`), 20 MiB valid processing improved from `1,280 ms` wall / `631 ms` max timer drift (session baseline) to **`732 ms` wall / `421 ms` drift** (-42.8% wall), 10 MiB valid improved `497 ms / 236 ms` → **`394 ms / 114 ms`**, and 5 MiB valid drift dropped `190 ms` → **`97 ms`**. Remaining 20 MiB drift (~224–421 ms under 4× throttle) reflects unavoidable structured clone serialization + CodeMirror `doc.toString()` over 20 MiB strings (~50–100 ms unthrottled).
- **Memory & heap measurement limitations:** CDP `JSHeapUsedSize` in the escalating multi-iteration `limits.spec.ts` loop remains near the loop's high-water mark (`48.5 → 48.6 MB`) due to V8 OldSpace / incremental retention across repeated uploads in one tab; an isolated single 20 MiB upload → process → Reset run (`CollectGarbage`) drops main-thread `JSHeapUsedSize` from `24.95 MiB` → `4.78 MiB`. CDP `JSHeapUsedSize` excludes Web Worker heap and native DOM/CodeMirror buffers and is a lab diagnostic, not a security guarantee.
- **Mobile palette axe flake fix:** Awaited `.cdt-search-dialog` `getAnimations()` completion in `tests/e2e-fixtures/search-prefs-fixture.spec.ts` so axe never evaluates blended opacity during the 150 ms `cdt-pop` animation.
- **Lab Core Web Vitals & bundle baseline (local preview `dist/` served by Wrangler 4.173.1 over HTTP/HTTPS; no field CrUX data exists pre-launch):**
  - Lighthouse 13.8.0 (mobile preset, preview HTTP server — SEO score `66` reflects expected preview `noindex`): `/` (`Perf 100`, `A11y 100`, `BP 100`, `FCP 973 ms`, `LCP 973 ms`, `TBT 0 ms`, `CLS 0`), `/tools` (`Perf 100`, `A11y 100`, `LCP 1715 ms`, `CLS 0`), `/json-tools` (`Perf 100`, `LCP 1063 ms`, `CLS 0`), `/json-minifier` (**Perf `100`** up from `77`, `LCP 1124 ms`, `TBT 0 ms`, **CLS `0`** down from `0.6495` after adding the static SSR placeholder), `/guides/json-minification` (**Perf `100`** up from `89`, `LCP 979 ms`, `TBT 0 ms`, **CLS `0`** down from `0.2197` after preloading Latin WOFF2 fonts and adding metric-matched fallback `@font-face` rules).
  - Playwright Chromium (`1280×900`, unthrottled local HTTPS): cold FCP/LCP `128–160 ms`, warm FCP/LCP `40–52 ms`, Sample → Minify interactive transition `14.7 ms`; `perf.spec.ts`: editor init median `65.2 ms`, worker main-thread max drift `1 ms`, 1 MiB typing `17 ms` avg / `0` long tasks.
  - Built bundles (`dist/_astro/`): shared CSS `7.8 KB` gzip (`34.2 KB` raw); discovery initial JS ~`5–6 KB` gzip (0 React/editor bytes); `/json-minifier` adds React client (`65.8 KB` gzip) + workspace/CodeMirror chunk (`121.4 KB` gzip) + lazy worker (`2.1 KB` gzip). `pnpm bench:search` (Node v24.14.0): 40 / 217 / 500 synthetic tools → query p95 `0.060` / `1.487` / `3.681 ms`, index gzip `5.6` / `7.7` / `10.7 KB`.

## 14. Prompt 13 shared workspace & JSON Formatter baseline (2026-12-16)
- **Shared infrastructure & cold desktop CLS fix:** Extracted `WorkspaceHost.astro`, `src/islands/workspace/registry.ts` (dynamic per-tool island imports), `src/lib/share.ts` (in `ToolLayout.astro`), and `src/engines/json-shared/scan.ts`. Adding a `var(--cdt-split, 50%)` CSS fallback in `ToolWorkspace.tsx` plus tuned SSR skeleton heights resolved the intermittent Prompt 12 cold desktop CLS regression on `/json-minifier` (`0.2203` → `0.0002` across 5/5 cold desktop runs).
- **Bundle comparison vs. Prompt 12 (`dist/_astro/`):** `ToolWorkspace` `120.7 KiB` gzip (`375,581` B raw, vs `121.4 KiB` prior), React client `65.8 KiB` gzip, `JsonMinifier` `1.19 KiB` gzip + worker `2.57 KiB`, `JsonFormatter` `1.34 KiB` gzip + worker `2.70 KiB`, `ToolLayout` share module `0.30 KiB` gzip; discovery routes keep `0` React/editor bytes.
- **Lighthouse 13.8.0 (fixture HTTP Wrangler, mobile preset):** `/json-formatter` (`Perf 100`, `A11y 100`, `BP 100`, `FCP 1134 ms`, `LCP 1134 ms`, `TBT 7 ms`, `CLS 0`), `/json-minifier` (`Perf 100`, `A11y 100`, `BP 100`, `FCP 1126 ms`, `LCP 1126 ms`, `TBT 3 ms`, `CLS 0`).
- **4× CPU-throttled Chromium JSON Formatter benchmark (`tests/e2e-formatter/limits.spec.ts`):**
  - `1 KiB` valid `85 ms / 85 ms` drift (invalid `24 / 23`), `128 KiB` `16 / 27` (`44 / 45`), `512 KiB` `151 / 72` (`91 / 21`), `1 MiB` `86 / 17` (`75 / 10`), `5 MiB` `294 / 158` (`252 / 116`), `10 MiB` (`hardBytes`) `468 ms / 216 ms` drift (`330 / 101`).
  - Adversarial resource guards: `2,501` nesting (`INPUT_TOO_DEEP`) `35 ms / 53 ms` drift; `8.2 MiB` compact array expanding past `20 MiB` (`OUTPUT_TOO_LARGE`) `861 ms / 63 ms` drift; `864 KB` 4-byte emoji payload `111 ms / 89 ms` drift.
  - Heap (`JSHeapUsedSize` baseline `1.65 MiB` → `27.0 MiB` at `10 MiB` → `27.0 MiB` in multi-run loop; same CDP multi-iteration retention caveat documented in §13).

## 15. Prompt 13E JSON category audit & 12-tool bundle baseline (2026-12-16)
- **Full JSON category coverage:** All 12 JSON tools (`json-minifier` published; 11 remaining tools implemented cleanly as `draft` pending founder review) verified by unit/property/compiler tests (`tests/unit/json-category-audit.test.ts`), `check`, `lint`, `check:registry`, preview + production `build`/`check:seo`, `check:build`, 5-browser Playwright + axe WCAG 2.2 AA (`pnpm test:e2e:json-tools`: `30/30` passing across Chromium, Pixel 7, Firefox, WebKit, iPhone 13), and desktop/mobile screenshot inspections.
- **Measured `dist-fixtures/_astro/` bundle sizes (gzip):**
  - Shared runtime: CodeMirror chunk (`parts.*.js`) `115.8 KiB` (`351,765` B raw), React runtime (`client.*.js`) `67.4 KiB`, `ToolWorkspace` `6.68 KiB`, `scan.js` `2.70 KiB`, `ast.js` `2.25 KiB`, shared CSS `8.24 KiB`.
  - Per-tool route-lazy islands: `JsonMinifier` `1.25 KiB`, `JsonValidator` `1.29 KiB`, `JsonFormatter` `1.41 KiB`, `JsonEscape` `1.80 KiB`, `JsonUnescape` `2.30 KiB`, `JsonToCsv` `2.77 KiB`, `JsonToYaml` `2.78 KiB`, `JsonToXml` `3.18 KiB`, `JsonToTypeScript` `3.39 KiB`, `JsonRepair` `4.16 KiB`, `JsonDiff` `5.62 KiB`, `JsonViewer` `5.74 KiB`; per-engine workers `0.97–5.47 KiB` gzip. Discovery routes continue loading `0` React or CodeMirror bytes.

## 16. Prompts 13F–13H dev discovery, independent oracles & 4× CPU benchmarks (2026-12-16)
- **Independent test-only parser verification (AGENTS R3):** Pinned `yaml@2.9.1` (ISC, already present in `pnpm-lock.yaml`) and `sax@1.6.1` (BlueOak-1.0.0, strict XML 1.0 streaming parser) strictly as `devDependencies` with zero production runtime increase. Verified YAML 1.2 ambiguity quoting & multiline fidelity against `YAML.parseDocument(..., { strict: true })`, XML 1.0 well-formedness & sanitized-name collisions via `sax.parser(true)`, CSV flattened/literal column collision preservation (`a.b` vs `a.b (2)`), Diff extreme exponent precision (`1e9007199254740992` vs `1e9007199254740993`) via `BigInt` canonical normalization, Repair `50` inline displayed / `10,000` tracked repair cap (`REPAIR_CHANGE_LIMIT`) + undoable `"Apply repaired JSON to input"`, and Viewer WAI-ARIA `ArrowDown`/`ArrowUp` DOM focus tracking.
- **4× CPU-throttled Chromium benchmarks (`dist-fixtures/` via Wrangler HTTPS, `review-13g.spec.ts`):**
  - Replaced an $O(n^2)$ shape-name collision loop in `src/engines/json-to-typescript/index.ts` (`allocShapeName`) and added an integer fast-path length guard: `1 MiB` uniform array generation dropped from **`9,565 ms` → `478 ms`** (~20× speedup), while `2 MiB` dense arrays hit the `200,000`-node AST cap cleanly in `419 ms`.
  - Measured `~2 MiB` (`2,097,087` B) wall times under 4× throttling across tools: Minifier `887 ms`, Formatter `452 ms`, Validator `395 ms`, Escape `577 ms`, Unescape `444 ms`, CSV `605 ms`, YAML `500 ms`, XML `736 ms`, Repair `553 ms`, Viewer (AST + tree build) `2,940 ms`; Diff (`184 KiB`) `672 ms`. JS heap remained stable around ~`12 MB` baseline with zero third-party network requests or localStorage payload leakage.
- **Automated vs. manual accessibility scope:** Playwright + `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`), light/dark themes, multi-width horizontal overflow checks (`320`–`1440` px), `200%` zoom reflow (`640px`), `prefers-reduced-motion`, and organized screenshots (`playwright-report/review-13g/<tool-id>/`) all passed (`0` violations). Screen-reader verification (NVDA + Firefox, VoiceOver + Safari) and physical mobile device testing remain manual pre-launch checks (§9).

## 17. Phase 13I–13J post-publication Lighthouse & production bundle baseline (2026-12-16)
- **Registry state:** `12` published JSON tools, `2` published technical guides, `3` active categories (`/json-tools` `12`, `/xml-tools` `1`, `/yaml-tools` `1`), `28` remaining incomplete tools kept `draft` and excluded (`21` built routes).
- **Lighthouse `13.8.0` (mobile preset, `PUBLIC_SITE_ENV=production` build served locally by Wrangler HTTP — lab measurements only; no field CrUX data exists pre-launch):**
  - All `12` published JSON tools (`/json-minifier`, `/json-formatter`, `/json-validator`, `/json-escape`, `/json-unescape`, `/json-to-csv`, `/json-to-yaml`, `/json-to-xml`, `/json-viewer`, `/json-diff`, `/json-to-typescript`, `/json-repair`): **Performance `100`**, **Accessibility `100`**, **Best Practices `100`**, **SEO `100`**, **`CLS 0.0000`**, `TBT 2–24 ms`, `LCP 1083–1133 ms`.
  - Discovery & guide routes: `/` (`Perf 100`, `A11y 100`, `BP 100`, `SEO 100`, `LCP 1000 ms`, `TBT 0 ms`, `CLS 0.0000`), `/tools` (`Perf 99`, `A11y 100`, `BP 100`, `SEO 100`, `LCP 1855 ms`, `TBT 0 ms`, `CLS 0.0000`), `/json-tools`, `/xml-tools`, `/yaml-tools`, `/guides/json-minification` (all `Perf 100`, `A11y 100`, `BP 100`, `SEO 100`, `TBT 0 ms`, `CLS 0.0000`).
- **Production `dist/_astro/` bundles (gzip):** shared CSS `8,274 B`; discovery initial JS `340–1,972 B` per module (`0` React/CodeMirror/worker bytes); shared workspace React `67,413 B` + CodeMirror `115,956 B` + `ToolWorkspace` `6,863 B`; per-tool islands `1,248–5,831 B`, workers `1,021–5,615 B`. `pnpm bench:search` (Node v24.14.0): 40 / 217 / 500 tools query `p95` `0.068` / `1.166` / `3.359 ms`.

## 18. Prompt 14.0 corrective checkpoint & reproducible JSON Viewer benchmark protocol (2026-12-17)
- **Clean-checkout Vitest determinism:** `tests/setup/astro-content-sync.ts` runs Astro CLI `sync` during Vitest `globalSetup` and copies `node_modules/.astro/data-store.json` to `.astro/data-store.json`, guaranteeing `getEntry(...)` works from a fresh checkout with zero prior build/dev caches (`3×` consecutive wiped runs passed `1,287/1,287`, then `1,288/1,288` after adding packed-tree unit coverage).
- **URL vs. HTML count reconciliation:** Production `dist/` emits `21` `.html` files consisting of `20` indexable URLs matching `dist/sitemap.xml` plus `dist/404.html` (`<meta name="robots" content="noindex, nofollow">`, no canonical link, excluded from sitemap). `JsonViewer.tsx` and `JsonDiff.tsx` also now share `WorkspaceFooter` (`Data handling` → `#limits-and-resource-protection`) with the 10 `ToolWorkspace` tools.
- **JSON Viewer reproducible benchmark protocol (`tests/e2e-json-tools/viewer-bench.spec.ts`, gated behind `CDT_VIEWER_BENCH=1`):** Runs against `dist-fixtures/` served over Wrangler HTTPS in Playwright Chromium with CDP `Emulation.setCPUThrottlingRate({ rate: 4 })`. Each case executes `3` measured runs (run `1` = cold for that shape, runs `2–3` = warm), recording wall time to terminal `data-status`, `16 ms` interval `maxDrift` responsiveness, `HeapProfiler.collectGarbage` peak/post-reset `JSHeapUsedSize` (`MiB`), plus `3` mid-flight `Cancel` runs on the `450k`-node array.
- **Before vs. after bottleneck fix (`EngineResult.data` + columnar `PackedViewerTree`, eliminating worker `JSON.stringify`, synchronous main-thread `JSON.parse`, `450k` per-node objects/`childIds`/`[i]`/`path` strings):**

| Case | Bytes | Before cold / median / worst (ms) | Before drift med / worst (ms) | Before peak heap (MiB) | After cold / median / worst (ms) | After drift med / worst (ms) | After peak heap (MiB) |
|---|---:|---:|---:|---:|---:|---:|---:|
| `small-2KiB-nested` | 1,907 | 120 / 18 / 120 | 0 / 0 | 6.41 | 87 / 39 / 87 | 0 / 0 | 6.38 |
| `medium-256KiB-worker` | 262,037 | 282 / 182 / 282 | 141 / 164 | 19.05 | 161 / 161 / 176 | 91 / 107 | 12.76 |
| `large-2MiB-objects` | 2,097,065 | 922 / 982 / 1,013 | 87 / 583 | 92.93 | 234 / 228 / 234 | 55 / 58 | 32.15 |
| `near-limit-9.5MiB-strings` | 9,931,625 | 264 / 267 / 273 | 92 / 99 | 125.12 | 252 / 250 / 252 | 88 / 111 | 64.31 |
| `near-limit-450k-nodes` | 900,001 | 2,332 / 2,182 / 2,332 | 1,365 / 1,684 | 287.36 | 369 / 369 / 389 | 96 / 104 | 84.44 |
| `deep-2400-nesting` | 14,401 | 114 / 114 / 116 | 0 / 0 | 307.51 | 35 / 35 / 40 | 0 / 0 | 87.88 |
| `guard-500k1-nodes` (`invalid`) | 1,000,003 | 120 / 121 / 121 | 14 / 20 | 308.00 | 141 / 127 / 141 | 10 / 21 | 88.36 |
| `invalid-9.5MiB-eof` | 9,961,336 | 365 / 363 / 365 | 83 / 85 | 308.25 | 336 / 352 / 405 | 80 / 88 | 88.60 |

  Cancellation latency (`Cancel` on `450k`-node array, 3 runs): `[42, 33, 32] ms` before → `[142, 40, 43] ms` after. Baseline `JSHeapUsedSize` `3.53 MiB` before / `3.54 MiB` after; cumulative end-of-loop OldSpace heap dropped `308.31 MiB → 88.64 MiB` (CDP `JSHeapUsedSize` reflects single-tab V8 OldSpace retention across 27 sequential parses and excludes Web Worker heaps).

## 19. Prompt 14 XML & SQL tools benchmark & verification baseline (2026-12-18)
- **Correctness & security verification:** All 4 XML engines (`xml-format`, `xml-minify`, `xml-validate`, `xml-to-json`) pass unit tests + independent `sax@1.6.1` oracle parity checks with DOCTYPE/entity expansion disabled by construction (`SECURITY.md §3`). Both SQL engines (`sql-format`, `sql-minify`) verify verbatim non-whitespace token parity across `standard`, `postgresql`, and `mysql` dialects.
- **4× CPU-throttled Chromium benchmark (`tests/e2e-xml-sql/xml-sql-bench.spec.ts`, `CDT_XML_SQL_BENCH=1`, 3 runs per case against `dist-fixtures/` Wrangler HTTPS):**
  - `xml-formatter`: `2 KiB` `50 ms` med (`151` worst, `0` drift, `6.35 MiB`), `256 KiB` `115 ms` (`172` worst, `16` drift, `9.07 MiB`), `2 MiB` `239 ms` (`258` worst, `31` drift, `15.89 MiB`), `2,400` deep `305 ms` (`336` worst, `0` drift, `51.75 MiB`), invalid `2 MiB` EOF `203 ms` (`212` worst, `40` drift, `52.27 MiB`); worker `Cancel` on `9.5 MiB` `125 ms`.
  - `xml-minifier` (`2 MiB`): `222 ms` med (`233` worst, `40` drift, `11.70 MiB`).
  - `xml-validator` (`9.5 MiB` near `10 MiB` cap): `425 ms` med (`433` worst, `93` drift, `5.71 MiB`).
  - `xml-to-json` (`2 MiB`): `234 ms` med (`270` worst, `53` drift, `12.69 MiB`).
  - `sql-formatter`: `2 KiB` `58 ms` (`76` worst, `0` drift, `6.45 MiB`), `2 MiB` `204 ms` (`258` worst, `79` drift, `13.90 MiB`), invalid `2 MiB` `167 ms` (`211` worst, `85` drift, `15.32 MiB`).
  - `sql-minifier` (`9.5 MiB` near `10 MiB` cap): `712 ms` med (`720` worst, `167` drift, `37.29 MiB`).
- **Measured `dist-fixtures/_astro/` bundle sizes (gzip):** `XmlMinifier` `1.22 KiB`, `XmlFormatter` `1.33 KiB`, `SqlMinifier` `1.34 KiB`, `XmlValidator` `1.37 KiB`, `SqlFormatter` `1.47 KiB`, `XmlToJson` `2.74 KiB`, shared XML parser chunk `4.69 KiB`, worker bundles `0.97–6.30 KiB`. Discovery pages continue loading `0` React or CodeMirror bytes.

## 20. Prompt 15 Encoding & Decoding tools verification baseline (2026-12-18)
- **Unit & property verification:**
  - `base64-encode` & `base64-decode`: RFC 4648 §10 test vectors, non-Latin1/emoji UTF-8 byte encoding (`TextEncoder`), URL-safe alphabet & 76-char wrap, `10 MiB` input / `20 MiB` output caps, raw uploaded `Uint8Array` preservation, strict alphabet/padding diagnostics, non-UTF-8 binary byte payload guard (no image preview), and seeded property round-trips (`11` tests).
  - `url-encode` & `url-decode`: RFC 3986 component (`encodeURIComponent`) vs full-URL (`encodeURI`), `+` space form encoding, lone surrogate diagnostics, `5 MiB` encode / `20 MiB` decode limits, position-exact malformed `%XX` / invalid UTF-8 diagnostics without throwing `URIError`, `URL_DOUBLE_ENCODING_HINT`, and seeded property round-trips (`9` tests).
  - `jwt-decode`: RFC 7519 §3.1 JWS + §6.1 `alg: "none"` vectors, lossless Header/Payload JSON preservation (`scanJson`/`parseJsonAst`), raw signature bytes, human `exp`/`iat`/`nbf` UTC + expiry deltas, `JWT_SIGNATURE_NOT_VERIFIED`, non-erroring 5-part JWE `"cannot decode"` state, zero network/storage/logging (`5` tests).
- **Measured `dist-fixtures/_astro/` gzipped bundles:** `UrlDecoder` `1.24 KiB`, `Base64Decoder` `1.27 KiB`, `Base64Encoder` `1.28 KiB`, `UrlEncoder` `1.32 KiB`, `url-shared` `1.48 KiB`, `base64-shared` `2.35 KiB`, `JwtDecoder` `8.59 KiB`.
- **5-browser Playwright E2E (`tests/e2e-encoding/encoding.spec.ts`):** Verified `chromium`, `chromium-mobile`, `firefox`, `webkit`, and `mobile` across strict CSP, `ADR-016` switch links, `Data handling` anchors, raw binary `.bin` encode/download, `alg:none` & 5-part JWE warnings, URL component/full + double-encoding hint, XSS inertness, `320px` reflow (`ToolLayout.astro` `flex-wrap` fix), and WCAG 2.2 AA axe (`5 passed`).

## 21. Prompt 16 HTML & CSS Utilities verification baseline (2026-12-18)
- **Dependency evaluation & deferral (`ADR-041`, `ADR-042`):** Evaluated Prettier standalone (`82.9 KiB` raw / `27.4 KiB` gzip + `html.mjs` `50.9 KiB` gzip / `postcss.mjs` `46.9 KiB` gzip), `csso` (`~30 KiB` gzip; restructures by default), `lightningcss-wasm`, and `@minify-html/wasm` / `html-minifier-terser`. Adopted zero-dependency in-house engines for the five shipped tools (`@codemirror/language` `StreamLanguage` HTML/CSS highlighting) and deferred `html-minifier` (`status: 'draft'`, unimplemented) per `RISKS.md D13` (`0` new runtime dependencies).
- **Unit & independent oracle tests:**
  - `html-entity-encode` & `html-entity-decode`: Minimal / non-ASCII numeric / named encoding modes, full `2,125` WHATWG HTML5 named entity + `106` legacy semicolon-optional reference table (`whatwg-entities.ts`, `11.7 KiB` gzip), parity against independent `entities@9.0.0` oracle across all `2,125` entities, Windows-1252 `0x80–0x9F` + invalid code-point replacement, and seeded Unicode property round-trips without `innerHTML`/`DOMParser` (`10` tests).
  - `html-format`: Iterative parser (`1,000`-depth, `500,000`-node, `10 MiB` input / `20 MiB` output caps), `2`/`4`/`tab` indent, `wrapWidth` attribute wrapping, verbatim `<pre>`/`<textarea>`/`<script>`/`<style>` preservation, inline phrasing spacing integrity, inert text output, and idempotence (`5` tests).
  - `css-format` & `css-minify`: State-machine tokenizer (`2,500`-depth, `1,500,000`-token, `10 MiB`/`20 MiB` caps), cascade/comment/custom-property/`@media`/`@supports` preservation, `restructure: false` default (`/*! */` banners, custom property blank fallbacks `--var: ;`, `@media` keyword spacing, descendant `:hover` spacing, `calc()` `+`/`-` math spaces), optional `restructure: true` empty-rule/trailing-semicolon cleanup, idempotence, and independent `prettier/plugins/postcss` parse verification (`9` tests).
- **Measured `dist-fixtures/_astro/` gzipped bundles:** `CssFormatter` `1.17 KiB`, `CssMinifier` `1.20 KiB`, `HtmlEntityDecoder` `1.22 KiB`, `HtmlEntityEncoder` `1.36 KiB`, `css-shared` `2.87 KiB`, `HtmlFormatter` `4.06 KiB`, `html-entity-shared` `13.45 KiB`. Discovery pages continue loading `0` React or CodeMirror bytes.
- **5-browser Playwright E2E (`tests/e2e-html-css/html-css.spec.ts`):** Verified `chromium`, `chromium-mobile`, `firefox`, `webkit`, and `mobile` across strict CSP, `ADR-016` switch links, `Data handling` anchors, entity modes & legacy `&notit;` handling, verbatim `<pre>`, CSS indent + `css-minifier` safe vs `restructure` mode, XSS inertness, `320px` reflow, zero third-party requests, and WCAG 2.2 AA axe (`5 passed`).

## 22. Prompt 17 Generators & Text Utilities verification baseline (2026-12-18)
- **Templates & dependency evaluations (`ADR-043`, `ADR-044`):** Implemented `GenerateWorkspace.tsx` (`template: 'generate'`), `StatsWorkspace.tsx` (`template: 'stats'` selected for `Word Counter`), and shared `CompareEditors.tsx` reused by both `JsonDiff.tsx` and `TextDiff.tsx`. Chose zero-dep in-house RFC 9562 UUID v7 + linear-space Myers `O((N+M)D)` text diffing (`0` new runtime dependencies; `diff@9.0.0` BSD-3-Clause `9.74 KiB` gzip evaluated in `ADR-044`).
- **Unit & correctness tests (`57` files / `1,390` tests total):**
  - `uuid-generate`: UUID v4 (`crypto.randomUUID`), RFC 9562 v7 bit layout (`version=7`, `variant=1`), monotonic lexicographical order across `1,000` UUIDs at fixed millisecond timestamp, `Math.random` zero-call spy (`4` tests).
  - `password-generate`: explicit `2^32` rejection-sampling modulo-bias boundary tests, statistical uniformity over `10,240` digits, required-class Fisher-Yates shuffle, ambiguous exclusion, pool entropy (`4` tests).
  - `random-string-generate`: preset pools, custom-charset deduplication uniformity check, `<128`-bit cryptographic key warning, zero `Math.random` spy (`3` tests).
  - `case-convert`: all 9 modes via `Intl.Segmenter('und', { granularity: 'word' })` + acronym (`HTTPServer`), underscore/connector, digit boundary, caseless script (`日本語`), and locale-independent Turkish `i`/`I` checks (`4` tests).
  - `word-count`: `Intl.Segmenter` words, ZWJ emoji/diacritic grapheme clusters, CJK non-spaced words, exact UTF-8 bytes, paragraphs, approx. sentences, `200 WPM` reading time, `10 MiB` cap (`4` tests).
  - `text-diff`: lossless left/right sequence reconstruction across line/word/char modes, `ignoreWhitespace` & `ignoreCase`, `2 MiB` combined / `25k` token / `12k` char / `4,000` edit caps (`4` tests).
- **Measured `dist-fixtures/_astro/` gzipped bundles:** `random-shared` `0.42 KiB`, `CompareEditors` `0.70 KiB`, `UuidGenerator` `1.25 KiB`, `RandomStringGenerator` `1.39 KiB`, `PasswordGenerator` `1.43 KiB`, `CaseConverter` `2.20 KiB`, `GenerateWorkspace` `2.23 KiB`, `WordCounter` `4.20 KiB`, `TextDiff` `6.30 KiB`.
- **5-browser Playwright E2E (`tests/e2e-generators-text/generators-text.spec.ts`):** Verified `chromium`, `chromium-mobile`, `firefox`, `webkit`, and `mobile` across strict CSP, zero third-party network requests, zero generator `localStorage` persistence, UUID v4/v7 + uppercase/hyphenless, Password invalid empty-class alert + entropy, Random String low-entropy notice, Case Converter acronym/XSS inertness, Word Counter CJK/emoji metrics, Text Diff escaped `<script>`/`<img>` rendering + side-by-side (`>=1024px`) vs unified (`<1024px`), `320px` reflow, and WCAG 2.2 AA axe (`5 passed`).

## 23. Prompt 18 verification baseline (YAML & advanced developer utilities)

- **Scope & registry state:** `40` registered definitions (`39` implemented: `12` published JSON tools + `27` implemented drafts across JSON/XML/SQL/Encoding/HTML/CSS/Generators/Text/YAML/Developer tools; `1` deferred unimplemented draft `html-minifier` per `ADR-042`). Zero new runtime or dev dependencies (`package.json` runtime/dev dependencies unchanged; `yaml@2.9.1` remains dev-only oracle per `ADR-045`).
- **Route JS bundle sizes (`dist-fixtures/_astro/`, gzipped):**
  - `YamlFormatter`: `1.44 KiB` (`2.74 KiB` raw)
  - `YamlToJson`: `1.48 KiB` (`2.80 KiB` raw)
  - `FormConvertWorkspace` (shared): `1.95 KiB` (`5.80 KiB` raw)
  - `UnixTimestampConverter`: `2.21 KiB` (`5.29 KiB` raw)
  - `CronParser`: `3.69 KiB` (`9.50 KiB` raw)
  - `RegexTester`: `5.49 KiB` (`17.46 KiB` raw)
  - Discovery routes continue loading zero React or CodeMirror runtime bundles.
- **Engine benchmarks (`tests/perf/yaml-advanced.perf.ts`, Node 24 local unthrottled run):**
  - `YAML Formatter` (`820 B` / `234 KiB` / `1.46 MiB`): median `0.90 ms` / `43.91 ms` / `105.13 ms`; `>2 MiB` pre-parse rejection in `2.22 ms`; `132k`-node YAML bomb rejected at `100k` AST cap in `95.19 ms`.
  - `YAML to JSON` (`1.46 MiB`): median `118.40 ms`; billion-laughs alias bomb rejected cleanly at `100`-alias cap in `0.29 ms`.
  - `Unix Timestamp Converter` (ms/DST): median `0.21 ms`.
  - `Cron Expression Parser` (`*/15 9-17 * * 1-5`, 25 runs in `America/New_York`): median `3.11 ms`.
  - `Regex Tester` (`~1 KiB` groups / `495 KB` 1,000-match cap): median `0.18 ms` / `1.23 ms`.
- **5-browser Playwright E2E + ReDoS worker isolation (`tests/e2e-yaml-advanced/yaml-advanced.spec.ts`):** Verified `chromium`, `chromium-mobile`, `firefox`, `webkit`, and `mobile` (`5 passed`) under strict CSP (`style-src 'self'`), zero third-party network requests, XSS inertness, YAML comments/multi-doc & YAML 1.2 `yes` + numeric-key warnings, Unix `>=1e11` ms auto-detect & DST zone formatting, POSIX Cron union & Quartz error rejection, `320px` reflow, WCAG 2.2 AA axe, and real Web Worker `2.50 s` timeout termination + fresh-worker recovery against catastrophic backtracking (`@(?:(?:[a-z]+)+b|)`). Visual screenshots archived in `playwright-report/prompt-18/`.

## 24. Prompt 19 documentation audit (2026-12-22)

- **Scope:** all `39` implemented tools (`12` published, `27` drafts) and both guides against AEO.md §2, §3 and §6. Publication status is unchanged.
- **Automated (`tests/unit/documentation-audit.test.ts`):** required sections, `3–6` FAQs, engine codes against the documented error reference, copied passages between tools, and guide references. The `9` published JSON tools that had no troubleshooting section got one later the same day (§31).
- **Engine defects found by comparing documentation with behaviour, each with a regression test:**
  - Cron: `JUL`, `WED` and any range containing them were rejected as Quartz `L`/`W` tokens; ranges ending on Sunday (`5-7`, `FRI-SUN`) were rejected, and `0-7` matched Sunday only.
  - YAML to JSON: `012` and `5.` were copied into the output, which is not valid RFC 8259 JSON. An unquoted value with a second `: ` was accepted by both YAML tools although YAML forbids it.
  - JSON to YAML (published): date-like strings and `<<`/`=` were left unquoted, so YAML 1.1 parsers would change their type.
- **Reference links:** `scripts/check-references.mjs` runs weekly and on demand. The latest run (2026-12-22) checked `60` pages: `58` reachable, `0` dead, and `2` MySQL manual pages that refuse the checker.
- **Not covered:** human technical review (AEO.md §3.7), manual screen-reader checks and legal pages.

## 25. Prompt 20 security & privacy audit (2026-12-22)

- **Scope:** all `39` implemented tools (`12` published, `27` drafts) against SECURITY.md and §4.4. Publication status is unchanged.
- **Hostile input:** about `94,500` generated inputs of 32 KiB, plus structured cases, looking for exceptions and for time that grows faster than the input. Problems found and fixed, each with a regression test:
  - YAML Formatter and YAML to JSON reread the whole collection for every line of a multi-line `[…]` or `{…}`. 64 KiB took `6–9 s` on the main thread; ordinary pretty-printed JSON was affected too. Now about `10 ms`.
  - CSS Formatter reread the current line for every token (`4.7 s` at 128 KiB, now `37 ms`).
  - JSON Repair recomputed the line and column from the start of the input for every repair (`1.9 s` at 64 KiB, now `6 ms`).
  - Regex Tester could return gigabytes of overlapping captures, or build a replacement of any size, before its limits applied. Both now stop at 2 MiB (`REGEX_CAPTURE_LIMIT`, `REGEX_OUTPUT_TOO_LARGE`).
  - The YAML, CSS and JSON Repair changes gave identical results to the previous code on `10.8` million random inputs. The new replacement code matched `String.prototype.replace` on `180,000`.
- **Safe rendering:** `tests/e2e-workspace/security-privacy.spec.ts` feeds script and image payloads to every tool. The ESLint ban on `insertAdjacentHTML` did not apply to `.tsx` files, because a later rule entry replaced it; the list is now shared and covers more methods.
- **Privacy:** the same spec checks requests, URL, local and session storage, cookies, IndexedDB, caches, history state and console for every tool. No leak was found. Five tool pages used wording that SECURITY.md §6 rules out; they now use the approved wording, enforced by a unit test.
- **Headers:** `tests/e2e/headers.spec.ts` checks every header in `public/_headers` on each page type and data file.
- **Dependencies:** `pnpm audit` reports `0` high or critical and `3` moderate advisories (RISKS.md T17). All `12` runtime packages are used, all `700` lockfile entries come from the registry with integrity hashes, and all Actions are pinned by commit.
- **Not covered:** the real Cloudflare host (T38) and the legal pages (Q5). `security.txt` was added after the audit and is covered by `tests/e2e/headers.spec.ts`.

## 26. Prompt 21 SEO & AEO audit (2026-12-22)

- **Scope:** all `39` implemented tools (`12` published, `27` drafts), both guides, home, `/tools`, `/guides` and the category pages, against SEO.md and AEO.md. Publication status is unchanged.
- **Problems found and fixed, each with a regression test:**
  - Text was cut off on `7` tool pages (`1` published: JSON to XML). An unquoted ` #` in the YAML front matter starts a comment, so `11` lines lost the rest of their sentence, including one FAQ question and one FAQ answer.
  - JSON Escape (published) had an FAQ answer that said it converts `\r` to `\r`. It now says what the engine writes.
  - `13` draft titles were `66–71` characters long. All tool titles are now within `65`.
  - The `/json-tools` structured data listed the tools alphabetically while the page shows them in groups.
  - `/guides` had no breadcrumb or structured data, and `og:locale` was `en`, which is not a valid Open Graph value.
  - The HTML category text promised minifying, which is deferred (`ADR-042`). The XML and YAML texts now also cover the JSON converters that are published there.
- **Checks that SEO.md §10 promised but `check:seo` did not run:** title and description limits as errors, broken anchors, orphan pages, image `alt`, required structured data properties, and page content against its source. All are now enforced, with a broken fixture for each in `tests/seo/seo-rules.test.ts`. The previous production build fails the new check on the `/json-tools` order.
- **Static host:** `tests/e2e/seo.spec.ts` follows every internal link under Wrangler and checks status, canonical, redirects from duplicate URL forms, the noindex 404, robots.txt, the sitemap type, and a tool page without JavaScript.
- **Kept as is:** the JSON Minifier title (`64`) and description (`166`) are founder-approved. They pass the limits and give a warning.
- **Not covered:** Google's Rich Results Test and URL Inspection need a public URL (Prompt 23). No new keyword data was collected (`ADR-028`).

## 27. Prompt 22 accessibility, performance & regression audit (2026-12-22)

- **Scope:** all `39` implemented tools (`12` published, `27` drafts), both guides and the discovery pages, against §4.6, §6 and DESIGN.md §6. Publication status is unchanged.
- **Problems found and fixed.** Regression tests are in `tests/e2e-workspace/accessibility.spec.ts` (`54` tests). `19` of them were also run against the previous build, and all `19` failed there.
  - Contrast: out-of-date output was dimmed to 60 % opacity, which put its text below 4.5:1 in all `30` workspaces that marked it. It now loses its colour instead (DESIGN.md §5.8).
  - Out-of-date results: JSON Diff, Text Diff, Word Counter and Regex Tester kept showing old results after an edit without saying so, and the last three still let you copy them. They are now marked, and copying waits for a fresh result (ARCHITECTURE.md §5.2).
  - Announcements: messages such as "Copied" and result counts were inserted together with their live region, which screen readers often do not announce. The regions now stay in the page.
  - Forced colors: pressed buttons, regex flags, the selected tree row, the active difference, the search selection, the splitter and the editor's error line were invisible, and so was focus on the Regex Tester fields.
  - Focus was lost after Cancel, Reset, Try again and Apply fix. Options and History popovers now close on Escape and when focus leaves them.
  - Keyboard: scrollable results in Text Diff, Regex Tester and the JSON Validator report had no tab stop of their own, so reaching them by keyboard depended on the browser. The JSON Viewer tree could not be reached when a filter hid the selected row.
  - JSON Viewer rows had no indentation, because the spaces collapsed. Rows were 22 px high and are now 24 px. The splitter has a 24 × 24 px target.
  - Text Diff showed insertions by colour alone and scrolled sideways at 320 px. Three control names did not contain their visible text (WCAG 2.5.3).
- **Lighthouse `13.9.1`** (production build, local Wrangler, two full `pnpm lhci` runs after the fixes): Performance `99–100` on all five URLs; Accessibility, Best Practices and SEO `100`; CLS `0`. In the last run LCP was `976–1,146 ms` and TBT `0 ms`, except `119 ms` on `/json-minifier`. Before the fixes, `10` published pages scored `98–100` for Performance and `100` for the rest, with LCP `0.9–1.8 s`. Lighthouse sometimes fails to record a page load (`NO_NAVSTART`); the script repeats such a run.
- **Search under 4× CPU throttling** (Chromium 159 in a Linux container, same catalogues and queries as §10): p95 `0.9` / `3.3` / `12.5 ms` and index preparation `5.5` / `15.6` / `29.1 ms` at `40` / `217` / `500` tools. This is a slowed desktop CPU, not a phone.
- **Dependency audit:** no high or critical advisories. Three moderate ones in `css-what` (build-time only, through `astro` → `svgo`) were already present.
- **Not covered:** screen readers, a physical iPhone and a real Windows contrast theme (§9). Forced-colors tests run in Chromium only. Field data needs traffic (ADR-014).

## 28. Prompt 26 CSV to JSON and Hash Generator (2026-12-22)

- **Scope:** two new tools (ADR-049), published in the registry on 2026-12-22.
- **Engines:** `src/engines/csv-to-json/index.test.ts` and `src/engines/hash-generate/index.test.ts`. Digests are compared with published vectors and `node:crypto` at every length from `0` to `300` bytes and at `1 MiB`.
- **Browser:** `tests/e2e-json-tools/csv-to-json.spec.ts` and `tests/e2e-yaml-advanced/hash-generator.spec.ts` run the built pages with the real CSP: results, options, errors, raw file bytes, no third-party requests, no sideways scroll at 320 px, axe.
- **Benchmarks** (`tests/perf/csv-hash.perf.ts`, Node 22.24 in a Linux container, median of 5):

| Input | CSV to JSON | MD5 | SHA-1 | SHA-256 | SHA-384 | SHA-512 |
|---|---:|---:|---:|---:|---:|---:|
| 128 KiB | 3.7 ms | 3.4 ms | 2.0 ms | 3.2 ms | 4.9 ms | 5.1 ms |
| 9 MiB (CSV), 10 MiB (hash) | 339 ms | 260 ms | 151 ms | 216 ms | 448 ms | 562 ms |

- `5,000` identical column headers take `3.8 ms`. Each needs its own suffix, and a naive search for a free one is quadratic.
- **Not covered:** phones and other browsers were not benchmarked.

## 29. Privacy Policy and Terms review (2026-12-22)

- **Scope:** the text, facts and layout of `/privacy` and `/terms`. Founder decisions and legal questions: `docs/legal/README.md`.
- **Statements that were wrong and are corrected:**
  - "No share buttons": every tool page has one. It passes on the canonical page address only.
  - "Every guess is listed": JSON Repair lists the first `50` corrections and reports the total.
  - "We see only totals and blocked requests": Cloudflare documents samples of all requests in the dashboard.
  - "The browser will refuse if a script tries to connect anywhere else" was presented as proof of local processing. `connect-src 'self'` still allows requests to this site.
  - `__cf_bm` and `cf_clearance` were described as one thing. The first is for bot detection, the second records a passed challenge.
  - Closing the tab was said to remove the text, and workers to prevent freezing. Neither is guaranteed.
- **Regression tests:** `tests/unit/legal-pages.test.ts` runs every example in the Terms through its engine. `tests/e2e/legal.spec.ts` covers old section links, Share, blocked storage, table scrolling by keyboard, page scripts, reflow at seven widths and axe in both themes. With a marker in the input, no request address, header or body contained it. `tests/e2e-workspace/security-privacy.spec.ts` checks storage, cookies, IndexedDB, caches and addresses for every tool.
- **Known at the time, corrected in §31:** the JSON Repair page said that it "lists every change line by line", while its own error reference gives the limit of `50`.
- **Not covered:** screen readers, physical devices and the Cloudflare account settings.

## 30. Prompt 26 image, binary and hex tools (2026-12-22)

- **Scope:** Image to Base64, Base64 to Image, Binary Translator and Hex to Text (ADR-051), published in the registry on 2026-12-23.
- **Engines:** `index.test.ts` in `src/engines/{image-shared,image-encode,base64-image,binary-text,hex-text}`. Image tests use real files made with ImageMagick and FFmpeg (`tests/fixtures/images.ts`).
- **Browser:** `tests/e2e-encoding/image-tools.spec.ts` and `binary-hex.spec.ts` run the built pages with the real CSP: previews, output formats, downloads, errors, 320 px and axe. One test loads an SVG with scripts, stylesheets, frames and links to a listening server in both image tools and expects no script, no connection and no navigation.
- **Benchmarks** (`tests/perf/image-bytes.perf.ts`, Node 22.24 in a Linux container, median of 5):

| Input | Image to Base64 | Base64 to Image | Binary to text | Hex to text |
|---|---:|---:|---:|---:|
| 128 KiB | 7.2 ms | 2.3 ms | 6.8 ms | 5.3 ms |
| 10 MiB | 572 ms | 209 ms | 434 ms | 434 ms |

- For Base64 to Image the rows are the Base64 of a 96 KiB and a 10 MiB image. Text of 2 MiB takes 104 ms to binary and 76 ms to hex.
- **Not covered:** phones and other browsers were not benchmarked. The 50 million pixel preview limit was chosen, not measured.

## 31. JSON troubleshooting sections (2026-12-22)

- **Scope:** the nine published JSON tools that had none: Diff, Escape, Repair, to CSV, to TypeScript, to XML, to YAML, Unescape and Viewer. The documentation audit now requires the section on every tool, without exceptions.
- **Method:** each engine was run on typical mistakes first, and the sections describe what it did. `tests/unit/json-troubleshooting.test.ts` repeats those cases, so a change in behaviour fails the test.
- **Corrected on the JSON Repair page:** it claimed to list every change (the limit is `50`), and its error reference listed `.5` under the wrong code.
- **Not covered:** advice about other programs, such as importing a CSV column as text, has no automated test.

## 32. JSON Viewer copy and Case Converter speed (2026-12-22)

- **JSON Viewer:** **Copy value** on an object or array copied the row summary, such as `{2 keys}`. It now copies the content as compact JSON with the source number spelling, order and duplicate keys. Covered by unit tests, including `2,500` nested arrays, and by `json-13c.spec.ts`.
- **Case Converter:** ASCII words no longer go through grapheme segmentation. Output was identical to the previous engine on `120,000` random strings in all nine modes. The engine tests check that both paths split words alike.
- **Measured once** on 10 MiB (Node 22.24, Linux container, before → after):

| Mode | English text | Text with accents |
|---|---:|---:|
| camelCase | 30.2 → 2.8 s | 23.0 → 15.6 s |
| Title Case | 12.1 → 1.6 s | 11.7 → 7.6 s |
| Sentence case | 4.9 → 1.8 s | 4.2 → 4.4 s |
| snake_case | 15.3 → 2.8 s | 13.8 → 9.7 s |

- **Not covered:** browsers and phones were not benchmarked.

## 33. About and Contact review (2026-12-22)

- **Scope:** the text and facts of `/about` and `/contact`, and one heading on `/about`. The layout is unchanged.
- **Statements that were too broad and are corrected:**
  - "When input is broken, the tools aim to show where the problem is": now limited to syntax errors in JSON, YAML, XML and CSV, which have a tested line and column.
  - "Works on a phone, and is tested for keyboard use and accessibility": the checks are automated and use emulated phones. The page now says so, and that automated checks do not find every problem.
  - "Names the standards it follows": some tool pages refer to MDN or vendor documentation, not a standard.
  - "The tool's page explains its error codes" (Contact): the workspace shows a message and position, not the code. The bug report list asks for the message.
- **Regression tests:** `tests/unit/legal-pages.test.ts` runs the About examples through their engines, checks every published tool for limits, an error reference and references, and compares the operator and addresses with the Privacy Policy. `tests/e2e/legal.spec.ts` checks that section links between the four pages have a target.
- **Not covered:** screen readers, physical devices, and whether the two mailboxes receive mail.

## 34. Plain-language revision of the four site pages (2026-12-23)

- **Scope:** the text of `/about`, `/contact`, `/privacy` and `/terms`, and the facts row of `LegalPage.astro`. The storage table, the CSP excerpt and the tool examples are unchanged.
- **Removed:** the operator's name and country, and the governing-law clause that depended on the country (`docs/legal/README.md`). About no longer has the four cards; Contact keeps its cards, because they are links.
- **Regression tests:** the checks in §29 and §33 still apply. `tests/unit/legal-pages.test.ts` now also fails if a page names a person or country as the operator.
- **Not covered:** legal review, screen readers, physical devices, and whether the two mailboxes receive mail.

## 35. Open-source license page (removed 2026-12-23)

The page, its build check and their tests were removed (`ADR-053`, rejected).

## 36. Number Base Converter (2026-12-23)

- **Scope:** a new tool on the `form-convert` template. The template itself is unchanged.
- **Engine:** `src/engines/number-base/index.test.ts`. A 201-bit number and the endless fraction 1/10 are compared with values computed in Python. Five numbers go through all 35 bases and back.
- **Browser:** `tests/e2e-yaml-advanced/number-base.spec.ts` checks a 64-bit value, every option, the download, an error, 320 px and axe.
- **Speed** (Node 22.24, Linux container, median of 7, 4,096 characters): a decimal whole number takes 1.3 ms. The slowest input found, a base-36 fraction, takes 76 ms. The limit keeps typing responsive, because conversion runs on the page itself.
- **Not covered:** phones were not benchmarked, and no screen reader was used.

## 37. Markdown Viewer (2026-12-23)

- **Scope:** one new tool (ADR-055), published in the registry on 2026-12-23. `ToolWorkspace` gained two optional settings, `outputView` and `wrapInput`; tools that do not set them render as before.
- **Engine:** `src/engines/markdown-render/index.test.ts` runs the 652 examples of CommonMark 0.31.2 (`tests/fixtures/commonmark-0.31.2.json`, CC-BY-SA-4.0, test data only, not shipped), GFM cases, 20,000 random hostile documents whose output may contain only expected tags, and 17 inputs that make a careless parser slow.
- **Browser:** `tests/e2e-html-css/markdown-viewer.spec.ts` checks live updates, scroll position, both views, download, 320 px and axe. One test loads scripts, frames, styles, images and script links and expects no script, request or connection.
- **Benchmarks** (`tests/perf/markdown.perf.ts`, Node 22.24 in a Linux container, median of 5): 32 KiB 8.5 ms, 256 KiB 42 ms, 2 MiB 333 ms. In Chromium, one key press in a 256 KiB document (about 37,600 elements) blocked the page for 121 ms.
- **Not covered:** phones, screen readers, and Firefox and WebKit until the hosted run on `main`.

## 38. XML Viewer and the shared tree workspace (2026-12-23)

- **Scope:** XML Viewer and the move of the JSON Viewer body to `TreeWorkspace.tsx` (ADR-054).
- **Engine:** `src/engines/xml-viewer/index.test.ts` covers row kinds, white space, attribute normalization, XPath positions and namespaces, source ranges, the filter, 2,500 levels and the row limit.
- **Browser:** `tests/e2e-xml-sql/xml-viewer.spec.ts` evaluates every generated path with the browser's own XPath engine and expects exactly the right node. It also covers copying, keyboard, errors, the worker, 320 px and axe. The JSON Viewer tests are unchanged except for one renamed test attribute.
- **Benchmarks** (`tests/perf/xml-viewer.perf.ts`, Node 22.24 in a Linux container, median of 5):

| Input | Build tree | Filter by value | Filter by path |
|---|---:|---:|---:|
| 128 KiB, 7,621 rows | 23.8 ms | 0.6 ms | 1.4 ms |
| 10 MiB, 416,101 rows | 864 ms | 32 ms | 88 ms |

- **Not covered:** screen readers, physical devices, and Firefox and WebKit, which run on `main`.

## 39. Unix Timestamp Converter: microseconds, several lines, day boundaries (2026-12-23)

- **Microseconds:** values are held as whole microseconds in a `BigInt`, so decimals and 16-digit numbers keep every digit. In Auto, numbers from `1e14` are now microseconds. Before, they were read as milliseconds after the year 5138.
- **Corrected:** seconds and milliseconds before 1970 are rounded down, as POSIX and the ISO line do. `-1.5` seconds gave `-1` and now gives `-2`. Decimals beyond a millisecond were rounded or dropped.
- **Day boundaries:** expected values come from scanning each date with Python's `zoneinfo`: days of 23 and 25 hours, a skipped and a repeated midnight, a change at 00:01, a skipped calendar day and an offset with seconds.
- **Browser:** `tests/e2e-yaml-advanced/yaml-advanced.spec.ts` covers the three features, a partly unreadable list, the download, 320 px and axe.
- **Not covered:** physical devices and screen readers.

## 40. JSON Schema Validator (2026-12-23)

- **Engine:** `src/engines/json-schema-validate`. `suite.test.ts` runs the official JSON Schema Test Suite for drafts 4 to 2020-12 (`tests/fixtures/json-schema-suite`): 6,865 cases pass. Five kinds of file are left out by name, and 39 cases need another document; the test fails if that number changes. `index.test.ts` covers what the suite does not: positions, messages, exact numbers, warnings, limits.
- **Browser:** `tests/e2e-json-tools/json-schema-validator.spec.ts` runs the built page with the real CSP: errors and jumps, versions, formats, a pattern that never ends, 200 nested levels, no request to an address in the schema, 320 px and axe.
- **Benchmarks** (`tests/perf/json-schema.perf.ts`, Node 22.24 in a Linux container, median of 5, a list of orders with formats, a pattern and references):

| Input | Valid | With errors |
|---|---:|---:|
| 128 KiB | 20 ms | 9 ms |
| 1 MiB | 134 ms | 52 ms |
| 5 MiB | 696 ms | 252 ms |
| 10 MiB | 1,376 ms | 472 ms |

- Documents with errors are faster because listing stops at 200.
- **WebKit:** the hosted run on 2026-12-23 showed that WebKit ends a runaway pattern by itself before our 15 s limit and reports no match. In that test no match is the right answer. A text that would match only after very long backtracking could be reported wrongly there; this was not tested.
- **Not covered:** phones were not benchmarked; no screen reader or physical device was used.

## 41. SQL spacing (2026-12-23)

- **Rules:** `src/engines/sql-shared/spacing.ts`, used by SQL Formatter and SQL Minifier. Operators between two values have a space on both sides, a sign stays with its number (`-30`), and `LEFT(`, `CAST(` and similar functions are written without a space. MySQL rejects `CAST (`, which the formatter produced before. The `AND` of `BETWEEN` and the `FROM` of `EXTRACT(year FROM d)` stay on their line.
- **Tests:** `spacing.test.ts` covers all four dialects and formats every result a second time.
- **Random input:** 400,000 generated token sequences, old and new engine side by side (not in the repo). None that worked before failed, and formatting twice changed nothing.
- **Not covered:** the output was not run against real databases.

## 42. Touch sizes and toolbar menus (2026-12-23)

- **Tests:** `tests/e2e-workspace/touch.spec.ts` opens every tool on an emulated 320 px touch screen: buttons are at least 40 px tall, fields have 16 px text, and every toolbar menu stays inside the viewport. It checks the menus again at 1024 px, and that panel toolbars fit one row at 1024 and 1280 px.
- **Not covered:** the 16 px editor text on iOS depends on an iOS-only CSS feature, so no emulator applies it. Check it on an iPhone (section 9).

## 43. SVG Viewer (2026-12-23)

- **Engine:** `src/engines/svg-shared/index.test.ts`: lengths against the CSS unit table, sizes, the drawn copy, namespaces, entities, error positions, each warning with a counterexample, references that multiply, and seven inputs made to be slow.
- **Browser:** `tests/e2e-html-css/svg-viewer.spec.ts` checks the drawn size, zoom, backgrounds, download, 320 px and axe. A hostile file with scripts, linked files and HTML must run nothing and open no connection.
- **Not covered:** phones, screen readers, and drawings with costly filters.

## 44. YAML Validator (2026-12-23)

- **Engine:** `src/engines/yaml-validate/index.test.ts`. The `yaml` package (test only) is the second opinion on which files are valid, and its YAML 1.1 mode on what a value used to mean.
- **Stricter than the formatter:** the shared parser accepts some unquoted text that YAML forbids, such as `@name` or `a: - b`. The validator rejects it. Formatter and YAML to JSON are unchanged. A parser option, `customTags`, lets the validator accept `!Ref`.
- **Random edits:** 145,165 damaged copies of real files, compared with the `yaml` package (not in the repo). Of those counted, 95% had the same verdict. The rest are lines of inline collections or quoted text that are not indented enough (accepted here), odd tag names, and text below a finished value (rejected here). The page names the first and the last case.
- **Browser:** `tests/e2e-yaml-advanced/yaml-validator.spec.ts`: verdicts, jump to a value, custom tags, 320 px and axe.

## 45. SVG to PNG (2026-12-23)

- **Engine:** `src/engines/svg-to-png/index.test.ts`: sizes that keep the proportions, size limits, and the refusal of files that draw too much.
- **Browser:** `tests/e2e-html-css/svg-to-png.spec.ts` reads the downloaded file: PNG size, transparent and filled pixels, sharp edges after enlarging, and a picture embedded in the SVG. `<foreignObject>` must give an image or the message. A hostile file must open no connection.
- **Not covered:** a physical phone, and copying the PNG in Firefox and WebKit.

## 46. Color Converter (2026-12-23)

- **Engine:** `src/engines/color/index.test.ts`: known values for each format, refusals, reading back 4,096 written colors, colors outside sRGB, contrast against WCAG examples, and transparency.
- **Second opinion:** 20,000 random colors drawn by Chromium (not in the repo). Every color inside sRGB agreed within 1 of 255. Colors outside sRGB were not compared, because browsers handle them differently.
- **Names:** the 148 values were read from Chromium.
- **Browser:** `tests/e2e-html-css/color-converter.spec.ts`: typing, picking, both notations, contrast, download, 320 px and axe.

## 47. JSON Schema Generator (2026-12-23)

- **Engine:** `src/engines/json-schema-generate/index.test.ts`: merging in both orders, formats with counterexamples, options, unusual names, warnings with positions, and limits. 1,500 random documents must pass the schema made from them.
- **Browser:** `tests/e2e-json-tools/json-schema-generator.spec.ts`: options, warnings, download, 320 px and axe.

## 48. Remove Duplicate Lines (2026-12-23)

- **Engine:** `src/engines/lines-dedupe/index.test.ts`: every option, line breaks, positions of the notes, and 200,000 lines against a `Set`.
- **Browser:** `tests/e2e-generators-text/remove-duplicate-lines.spec.ts`: options, note, download, 320 px and axe.

## 49. Subnet Calculator and Lorem Ipsum Generator (2026-12-24)

- **Subnet engine:** `src/engines/subnet/index.test.ts`: 400 networks checked against `node:net` (first and last address inside, neighbors outside), RFC 5952 examples, /0, /31, /32, dividing without gaps, every refusal.
- **Lorem Ipsum engine:** `src/engines/lorem-ipsum/index.test.ts`: exact counts up to each limit, sentence shape, familiar start, limits.
- **Browser:** `tests/e2e-yaml-advanced/subnet-calculator.spec.ts` and `tests/e2e-generators-text/lorem-ipsum.spec.ts`: options, copy, download, errors, 320 px and axe.

## 50. Image Converter, Compressor, Resizer and Color Picker (2026-12-24)

- **Engines:** `image-output`, `image-convert`, `image-resize`, `image-compress`, `image-colors`, `png-palette` and `zip-store`. The palette PNG is read back by a small reader written from the specification; ZIP checksums are compared with Node's zlib.
- **Browser:** `tests/e2e-encoding/image-editing.spec.ts` reads the saved files: format, size, pixels, background, ZIP content, removed photo details, rotation, a size limit, a file that cannot shrink, wrong files, paste, keyboard picking, 320 px and axe.
- **Not covered:** a physical phone, its canvas limit, and very large sets.

## 51. Images to PDF (2026-12-24)

- **Engine:** the `pdf-images` tests check every offset in the cross-reference table, every stream length, the page layouts, the PNG filters by undoing them, and the JPEG reader with rotated, CMYK, wide-color, cut-off and extended files.
- **Browser:** `tests/e2e-encoding/images-to-pdf.spec.ts` saves a PDF and checks page order, sizes, unchanged JPEG data, removed photo details, exact PNG pixels, a rotated photo, the smaller file, refusals, 320 px and axe.
- **Firefox:** it saves WebP and PDF files and then opens them in a tab. Playwright reports no download there, so `tests/support/saved-file.ts` reads the file from the page. A separate run with Firefox 162 saved both files.
- **By hand:** a saved file was drawn with Poppler and compared with the preview.
- **Not covered:** printing, Adobe Acrobat, and sets that fill the memory of a phone.

## 52. Google Analytics with consent (2026-12-24)

- **Rules:** `tests/unit/consent.test.ts`: when an answer counts and expires, and what is left of an address or referrer. `security-audit.test.ts` compares `_headers` with `NO_ANALYTICS_TOOL_IDS`.
- **Browser:** `tests/e2e/analytics.spec.ts` opens the production address, answered from the tested build with its real headers. Asked in Germany and without a clear country, not asked in India. Where asked, no request to Google before a yes; nowhere after a no; no tool input in the commands given to Google, nothing on the sensitive tools and the 404 page, withdrawal, Global Privacy Control, 320 px and axe.
- **Not covered:** Google's real script. The tests use a stand-in. Check Realtime after the first release (DEPLOYMENT.md §9).

## 53. JSON Diff inside the documents (2026-12-24)

- **Engine:** `src/engines/json-diff/index.test.ts`: 2,000 pairs of random documents are laid out, and each side of the rows must parse back to its document. With key order ignored, "no difference" must agree with Node's deep comparison. A difference behind 30,000 equal values must be found.
- **Marking:** `tests/unit/mark-change.test.ts`: the marked part, emoji, very long values.
- **Browser:** `tests/e2e-json-tools/json-diff.spec.ts`: facing lines, filters, steps in a document of 60,000 lines, list entry to line, editing, error position, one column on a phone, 320 px and axe in both themes.
- **Measured once** in a cloud session, Node 24: two documents of 2 MB each, 252,000 rows, took 0.5 to 0.7 s in the engine.
- **Not covered:** physical phones and screen readers.

## 54. Text Diff with marked words (2026-12-24)

- **Engine:** `src/engines/text-diff/index.test.ts`: in 2,000 pairs of random texts every line appears once, in order and with its number. Versions of a line share a row even when a new line comes before them. The last line is no longer called changed because another line follows it.
- **Marking:** the same file covers `markWords`: changed words, ignored case, unrelated lines, very long lines.
- **Browser:** `tests/e2e-generators-text/text-diff.spec.ts`: marked words, filters, steps, editing, word mode, blank lines, 320 px and axe in both themes.

## 55. JSON Diff: lists, ignored fields and JSON Patch (2026-12-24)

- **Patch:** `src/engines/json-diff/extras.test.ts` applies the patches of 3,000 pairs of random documents with a separate small reader. Each result must equal the right document.
- **Lists:** 500 shuffled random lists show no difference in any order, and every value of both documents appears once.
- **Browser:** `tests/e2e-json-tools/json-diff.spec.ts`: match by id, ignored field, swap, copied report, downloaded patch, settings sheet on a phone.

## 56. Editors: find, folding, settings and JSON Lines (2026-12-24)

- **Units:** `tests/unit/editor-folding.test.ts`, `tests/unit/remembered-options.test.ts` (free text is never stored, damaged values are dropped), `src/engines/json-shared/lines.test.ts`.
- **Browser:** `tests/e2e-formatter/editor.spec.ts`: a match beyond the drawn lines, replace as one undo step, folding, settings after a reload and after a reset, JSON Lines, axe with the search open.
- **Privacy:** `tests/e2e-workspace/security-privacy.spec.ts` allows `cdt:opts:` with option values only.

## 57. Open a result in another tool (2026-12-24)

- **Targets:** `tests/unit/open-in.test.ts`: fitting formats, order, and no crossing to pages with their own policy, compared with `public/_headers`.
- **Browser:** `tests/e2e-workspace/open-in.spec.ts`: three tools in a row without a page load, Back and Forward with the inputs, no text in requests, storage or history, focus, axe, favorites, and a lost connection.

## 58. Improvements to thirteen tools (2026-12-24)

- **Quartz cron:** `src/engines/cron-quartz/index.test.ts`: every symbol, clock changes, and the same run times as standard cron after conversion in three time zones.
- **HMAC:** compared with OpenSSL for keys around the block size, and with RFC 4231.
- **UUID reader:** the examples of RFC 9562, appendix A.
- **Passphrases:** size of the list, first and last word reachable, entropy.
- **CSV:** nested names, clashes, uneven rows, and back from JSON to CSV.
- **Browser:** `tests/e2e-generators-text/tool-extras.spec.ts`, `regex-tester.spec.ts` and `tests/e2e-yaml-advanced/cron-builder.spec.ts`, with axe.

## 59. QR codes, Excel files, curl, JSONPath and chmod (2026-12-25)

- **QR Code Generator:** five symbols must equal those of segno module by module, and each error correction level fills version 40 to the last character. Run once: 62 symbols of all sizes were read back by ZXing.
- **Excel files:** compression is compared with Node's zlib in both directions. `tests/fixtures/workbooks/` has the same table saved by openpyxl and LibreOffice. Damaged files must give a message and never an exception. Run once: both programs opened the files that CSV to Excel writes.
- **cURL Converter:** the generated JavaScript is run against a stand-in for `fetch`. Run once: 15 commands in all five languages were sent to a local server, and the requests equalled those of curl.
- **JSONPath Tester:** the official suite of RFC 9535 (`tests/fixtures/jsonpath-suite/`, BSD-2-Clause).
- **Chmod Calculator:** every mode reads back, and seven are compared with `chmod` and `stat` on Linux.
- **Browser:** `tests/e2e-yaml-advanced/qr-chmod.spec.ts` and `tests/e2e-json-tools/tables-and-queries.spec.ts`, with 320 px and axe.
- **Not covered:** a scan with a physical phone, and Microsoft Excel itself.

## 60. PDF tools (2026-12-24)

- **Two readers:** `tests/support/pdf.ts` builds files with pdf-lib and reads the results with PDF.js, so the library that writes a file never checks it.
- **Pages:** `src/engines/pdf-document/index.test.ts` checks text, links, bookmarks, form fields, rotation, attachments and equal field names after merging, and unpacks every stream to show that a removed page left nothing behind.
- **Passwords:** both ciphers open in PDF.js with the password only, and the permissions arrive.
- **Added content:** page numbers and watermarks are checked for place and direction on pages turned by 0, 90, 180 and 270 degrees. A booklet is checked for every length up to 29 pages. Flattened forms have their answers as text and no fields.
- **Redaction:** the whole new file is unpacked and searched for the texts of the replaced page, its form fields, bookmarks and title. The boxes themselves are checked in the browser.
- **Images:** size, colors and the images that have to stay untouched, with a stand-in for the canvas.
- **Browser:** `tests/e2e-encoding/pdf-tools.spec.ts` uses all eighteen tools under the production headers and reads the saved files; axe in both themes.
- **By hand:** 162 PDF files from public packages were tried. 143 were rebuilt, reordered and merged, then drawn with PDFium before and after: no difference on the pages compared. Five damaged files were refused. The same files were numbered, marked, flattened and put on sheets. Flattened files looked like the originals except for the arrows of dropdown lists, and one form in which a white field box covers a text that PDFium shows.
- **Not covered:** Adobe Acrobat, real phones, files signed with a certificate, and files near the size limit.

## 61. Tools that update as you type (2026-12-24)

- **Default:** `formatter.spec.ts`, `review.spec.ts` and the suites of the other tools check that the switch is on at the first visit and that nothing is stored before it is changed.
- **Outdated results:** the accessibility tests and the tests of outdated output turn the switch off first (`startManual`). They still check that an outdated result cannot be copied or downloaded.

## 62. Code from JSON, TOML, JWT, bcrypt, px to rem and hidden characters (2026-12-25)

- **JSON to code:** `src/engines/json-to-*/index.test.ts` with shared cases in `src/engines/json-types/test-support.ts`. Run once: one document with nested lists, reserved words, maps, dates and a 30-digit number went through the generated code and came back the same, for C# (classes, records, Newtonsoft), Java (records and classes with Jackson, classes with Gson), Go, Python (Pydantic), Dart and Kotlin (kotlinx.serialization, Gson). The Moshi classes were only compiled, and the dataclasses and TypedDicts only imported.
- **TOML:** run once: all 720 files of toml-test for TOML 1.1. The 9 files of the 1.0 list that differ are features of 1.1. 213 documents written by JSON to TOML were read by Python's tomllib with the same content.
- **bcrypt:** known hashes in the unit tests. Run once: 24 hashes made by the Python package, with passwords up to 80 bytes, are the same.
- **JWT:** the signatures equal those of Node, and PyJWT accepts the tokens.
- **Browser:** `tests/e2e-json-tools/code-and-toml.spec.ts` and `tests/e2e-yaml-advanced/bcrypt-rem-blank.spec.ts`, with 320 px and axe.

## 65. Twelve small tools (2026-12-25)

- **Unit:** an `index.test.ts` beside each engine.
- **Run once:** every Roman numeral from 1 to 3,999 both ways; openpyxl read the JSON workbook. The SQL of CSV to SQL ran on PostgreSQL 17, MySQL 8.4, MariaDB 11, SQL Server 2022 and SQLite, 65 inputs each with hostile names and values, and every row was read back equal. Tables too wide for MySQL or SQL Server get a warning.
- **Browser:** `tests/e2e-json-tools/small-tools.spec.ts`, with 320 px and axe.
- **Not covered:** the Morse sound by ear, older database versions, and Discord itself.

## 64. Six more image tools (2026-12-25)

- **Rotate Image:** corners after quarter turns and mirroring, and for seven angles the cut lies inside the turned image. The browser test reads pixels of the saved files.
- **Black and White Image:** weights of the colors, contrast, and a threshold between two groups of brightness.
- **Watermark Image:** every position stays inside the image; repeated text reaches all four quarters.
- **PNG to ICO:** directory, order of rows, mask and the PNG part are checked byte by byte, and the browser opens the file.
- **Change Image DPI:** JFIF, EXIF and pHYs in both units, files cut off at every byte, and equal picture data before and after.
- **Browser:** `tests/e2e-encoding/image-editing.spec.ts`, with 320 px and axe.
- **Not covered:** Windows Explorer and print programs.

## 66. Crop, blur, metadata, merge, split and GIF (2026-12-25)

- **Engines:** frames of fixed shape in pixels, detail removed by both blurs, grid pieces that use every pixel once, joined sizes, and metadata of hand-made JPEG, PNG and WebP files cut off at every byte.
- **GIF:** every code stream is read back by a second LZW reader, also when the code table fills up.
- **Browser:** `tests/e2e-encoding/image-making.spec.ts` reads pixels and bytes of the saved files, with 320 px and axe.
- **Not covered:** real phones, photos of many camera makers, GIF players outside the browser.

## 70. Seven data visualization tools (2026-12-25)

- **Charts:** numbers in several styles, dates, header detection, every input format, a workbook, all message codes, no `NaN` in any type of chart, gaps, true distances of dates, peaks of 50,000 points, and percentages that add up to 100.
- **Venn:** every number of three circles lies inside its own part.
- **Word cloud:** no two boxes overlap and none leaves the picture, for 100 and 250 words.
- **JSON Visualizer:** no two boxes overlap; opening, closing and both limits.
- **Browser:** `tests/e2e-json-tools/charts.spec.ts` reads the size and pixels of saved PNG files, with 320 px and axe.
- **Not covered:** Illustrator, Figma and PowerPoint, and how a screen reader reads the pictures.

## 75. Browser extension (2026-12-25)

- `pnpm test:e2e:extension` installs the extension in the full Chromium next to the fixture build. The headless shell cannot run extensions; `E2E_CHROMIUM` names another Chromium.
- **Covered:** all five actions, line breaks, "Bearer" in front of a token, a selection that cannot be read, no trace of the text in requests, storage or history, an empty page after a reload, the popup, favorites from the site, the settings, and axe on the popup, the settings and the new line on tool pages.
- **Not covered:** the real right-click menu and the toolbar popup window, which belong to the browser. The test sends the event that the menu would send, and its build may read `localhost`, because only a real click grants `activeTab`. Try both by hand in Chrome and Edge before publishing.

## 76. Search that forgives misspellings (2026-12-25)

- `tests/unit/search.test.ts` checks filler words, misspellings, swapped letters and misplaced spaces against the real registry, that three-letter words and missing tools give no guess, and that guesses never appear beside real matches. `tests/e2e/search.spec.ts` checks the "Closest matches" heading in the search window.

## 77. Open a finished file in another tool (2026-12-25)

- `tests/e2e-workspace/open-files.spec.ts` moves two images through three tools into a PDF and back, checks that nothing is downloaded or sent, and opens every tool in the lists of Rotate Image and Rotate PDF. It also covers a lost connection and axe on the open menu.
- One test there imitates how Safari moves the focus when a button is pressed: to the element around it, not to the button. The menu used to close on that before the click arrived (found on an iPhone, 2026-12-26). WebKit on Linux focuses the button, so CI cannot show this by itself.
- `tests/unit/open-in.test.ts` checks the lists and that `FILE_TOOLS` is complete.
- **Not covered:** the menus of HEIC to JPG, Signature Maker and Video to GIF in a browser.

## 78. A file or a text in the homepage search (2026-12-25)

- `tests/unit/detect.test.ts` checks text and files of every kind, plain sentences that look a little like data, and that every kind leads to published tools.
- `tests/e2e-workspace/fit.spec.ts` opens every offered tool with a text or file of that kind and looks for it there. It also checks that nothing is sent or stored, Back, dropping, two texts, several PDFs, a lost connection, the keyboard, axe and the width on a phone, and that pasted words stay a search.
- **Not covered:** a real clipboard, and dropping from a real desktop.

## 79. Offline use (2026-12-25)

- `tests/e2e-workspace/offline.spec.ts` uses tools, cuts the connection and uses them again after a reload. It also covers a page never opened, that input and the part after "?" are not kept, "Clear stored data", and the manifest.
- The suites on `https://localhost` block the worker, because browsers start none behind a test certificate.
- **Not covered:** the worker in Firefox and Safari, installing the site, Safari on a real iPhone, and a browser that is out of space.

## 80. Homepage with tabs and pictures (2026-12-26)

- `tests/e2e-workspace/home.spec.ts`: a tab shows its tools in place, Back from a tool keeps the tab, every tab has all pictures (a missing one has no size), no axe findings, no sideways scrolling, and without the search index a tab opens its category page.
- `tests/unit/discovery.test.ts`: the tabs hold every category once, and every published tool has a picture.
- `fit.spec.ts` drops files on the page, because the homepage has no file button any more (ADR-105).

## 81. Lottie Viewer (2026-12-26)

- `src/engines/lottie-read/index.test.ts`: facts of a file, every message, compositions that contain themselves or multiply, and that no address, ID or class of the file is left.
- `tests/e2e-json-tools/lottie-viewer.spec.ts`: playing, stepping, stopping at the end, pixels of saved PNG files, reduced motion, the hint in both JSON tools, axe and 320 px. `security-privacy.spec.ts` opens a hostile file.
- **Not covered:** files of many export programs, a comparison with the iOS and Android players, a real iPhone.

## 82. From a guide to its tool (2026-12-26)

- `tests/unit/guide-content.test.ts` lists the guides that name a tool before their first heading, and checks what those sentences say about bcrypt, CSV to Excel and JSON Lines. The other statements repeat what tests of the guide or the tool already cover.
- `tests/e2e/discovery.spec.ts`: related tools with a note stand above "More guides" on a phone and beside the text on a computer.
- **Not covered:** whether more readers open a tool. Compare the clicks in Google Analytics some weeks after the release.

## 83. Search first on the homepage (ADR-107)

`tests/e2e-workspace/home.spec.ts`: the large search opens the dialog and takes the focus back, the header search appears after scrolling, and the categories are open on a wide screen and closed on a phone. Not covered: a real iPhone.

## 84. Data tools from the founder's list (ADR-108)

Unit tests sit beside each engine. `tests/e2e-workspace/added-tools.spec.ts` runs each sample, checks the download and runs axe on desktop and phone. Not checked: the files in Microsoft Excel, and the Rust code with a Rust compiler.

The video tools are tested in Chromium with `tests/fixtures/clip-sound.webm`. Not checked: MP4 and MOV input, Safari and phones.

## 85. Five guides about files (2026-12-28)

- `tests/unit/guide-content.test.ts` checks the picture sizes of the video guide against the compressor, its sums, the size of a ZIP with a photo and with repeated text, the settings of the logo guide and the limits of the CSV splitter.
- Measured by hand with the built tools in Chromium: the ZIP and GIF tables and the 30 second video. The clips came from the scikit-video package and are not in the repository. The Python script and the ffmpeg line were run.
- **Not checked:** sending through a real mailbox, and Power Query in Excel. Those follow the providers' own pages, which each guide links.

## 86. One-card layout of the PDF and video tools (ADR-113)

- `tests/e2e-encoding/pdf-tools.spec.ts`: at 1366 × 650 the choose button and the main button are in view, a setting has the same place before a file, with it and after Clear, and the focus stays on the choose button. On a phone an open settings sheet survives the arrival of a file. A number typed key by key into Max KB after a first result keeps the focus and all its digits.
- The tests of the single tools, axe, touch sizes at 320 px and hostile files run as before.
- **Not covered:** a real iPhone.

## 87. A smallest file size and named invisible characters (2026-12-28)

- `src/engines/image-compress/index.test.ts`: both limits are met, quality goes up before pixels, an impossible range is reported, and a KB counts as 1,024 bytes for the smallest size where there is room. `tests/e2e-encoding/image-editing.spec.ts` checks the bytes of saved JPEG and PNG files.
- `src/engines/json-shared/hidden.test.ts`: the name, the position and the fix in both parsers and in JSON Lines; strings stay as they are. `tests/e2e-json-tools/json-13a.spec.ts` uses the button in the page.
- **Not covered:** the smallest size in Safari, and a real upload form.

## 88. Larger files (ADR-120, 2026-12-29)
- **Engines alone** (Node 22, one run, generated data): at 50 MB JSON Formatter 2.2 s, Minifier 0.6 s, CSV to SQL 1.7 s, CSV to JSON 1.4 s, Hash Generator 0.9 s, Base64 Encoder 2.7 s, HTML Entity Encoder 2.9 s. At 25 MB CSV to Excel 6.3 s, Word Counter 7.0 s, Case Converter 5.1 s, SQL Formatter 4.2 s, XML to Excel 7.0 s with 2 GB of memory, the highest measured. At 50 MB SQL and CSS Minifier need about 3 GB, so they stop at 25 MB.
- **In Chromium on the built site** (desktop, not throttled), from choosing the file to the shown result: CSV to SQL 49 MB in 2.5 s, longest main-thread block 0.35 s; JSON Formatter 49 MB in 3.2 s, block 1.1 s; XML Formatter 24 MB in 2.9 s; JSON Viewer 24 MB in 2.1 s; JSON Diff with 12 MB on each side in 2.6 s, block 0.35 s. CSV Viewer reads the file on the main thread: 49 MB in 2.6 s, block 2.3 s; JSON Lines Viewer 49 MB blocks for 0.5 s. Typing in a 49 MB text blocks for at most 0.12 s.
- **Automatic:** `workspace-controller.test.ts` (opened, pasted and typed text), the limits tables in `tool-content.test.ts`, and `tests/e2e/large-files.spec.ts`.
- **Phone size** (Pixel 7 emulation, processor slowed 4 times): CSV to SQL 4.5 MB in 1.3 s, 49 MB in 6.8 s, longest block 1.1 s. Before `replaceText` in `CodeEditor.tsx` the hidden editor drew every line and the page hung.
- **Not checked:** real phones, and 50 MB files in Firefox and Safari.

## 89. Start of a tool page (ADR-121, 2026-12-29)
- Chromium with an empty cache, a local HTTP/2 server, from opening the page to the tool on the screen. At 10 Mbit/s, 80 ms delay and a processor slowed 4 times: CSV to SQL 0.95 to 0.61 s, Image Compressor 0.88 to 0.59 s. At 1.6 Mbit/s and 150 ms: 2.66 to 2.44 s and 2.12 to 1.91 s; there the page text appears about 0.4 s later in this emulation, which shares the line equally and ignores priorities.
- **Automatic:** `tests/e2e/tool-start.spec.ts`.

## 90. Controls on a laptop screen (ADR-122, 2026-12-30)
- **Automatic:** `tests/e2e-workspace/laptop-fit.spec.ts` opens every published tool at 1366 × 637, empty and with its sample, and lists each button, field and dropdown below the window. Rows of results (`data-result-row` and the lists named in the test) may be below. `chart-shared/index.test.ts` checks that the drawing for the page does not change the downloads.
- The security audit test allows one more request: the sample photo, at a fixed address on our own host.
- **By hand:** six video tools with a short clip at the same size; nothing was below.
- **Not covered:** a real iPhone.

## 91. Settings column on a big screen (ADR-123, 2026-12-31)
- **Automatic:** `tests/e2e-workspace/big-screen.spec.ts` opens every image and PDF tool with its sample at 1920 × 919 and fails when two things in the settings column are 80 px or more apart. It also sends a picture and a video on to a listed tool. `open-in.test.ts` covers the video tools.
- **By hand:** 113 tools at 1920 × 919 with their sample; phone, laptop and dark theme for the changed ones.
- **Not covered:** a real iPhone, and screens above 1920 px.

## 92. One look for all tools (ADR-124, 2026-12-31)
- **Automatic:** `tests/e2e-workspace/calm-layout.spec.ts` compares height, button and privacy line of seven empty tools, opens seven new samples, adds an image from the row below the list, scrolls a collage on a phone, and checks the focus after hiding the settings. `home.spec.ts` covers "Show all", "Your tools" and the line for new visitors. The security audit test allows one more request: the sample files, at fixed addresses on our own host.
- **Measured in Chromium** on all 176 tools at 1366 × 637 and 360 × 640: the privacy line is 16 px below the buttons wherever it stands under them. Contrast in the dark theme: outline buttons 5.3:1. Privacy strip: at least 8.7:1 in light and 12.3:1 in dark.
- **Not covered:** a real phone, and the video and sound samples in Safari.

## 93. Counting when a tool gives a result (2026-12-31)

- **Rules:** `tests/unit/tool-use.test.ts`: the listed tools exist, none is a tool without analytics, and no workspace uses the clipboard or a download link of its own.
- **Browser:** `tests/e2e/analytics.spec.ts`: copying the result of an opened file sends one event with the tool's ID and address and nothing else; a sample, a no and the sensitive tools send none; JSON Diff counts when the differences of the visitor's own documents are shown.
- **Not covered:** the figures in Google Analytics. After the release, look for `tool_result` in Realtime, and register `tool` as an event-scoped custom dimension there, or the reports cannot show it.
