# Architecture

Authoritative for: system structure, repository layout, registry contracts, workspace and worker design, client state. Decisions referenced as ADR-NNN live in DECISIONS.md.

## 1. Overview

```text
                 build time (Node)                                   runtime (browser)
┌───────────────────────────────────────────┐      ┌──────────────────────────────────────────────┐
│ src/registry  (typed metadata) ──validate──┐     │ Static HTML (all content, links, docs, JSON-LD)│
│ src/content   (tool docs, guides) ─schema──┤     │   ├─ island: ThemeToggle, FavoriteButton        │
│ src/engines   (pure TS) ──tests──┐         ├──►  │   ├─ island: CommandPalette (lazy index fetch)  │
│ src/pages     (Astro routes)     │  astro  │     │   └─ island: ToolWorkspace (tool pages only)    │
│                                  ▼  build  │     │        └─ dynamic import(engine) / Worker        │
│                    dist/  (HTML, JS, CSS, sitemap.xml, robots.txt, search-index.json, _headers)  │
└───────────────────────────────────────────┘      └──────────────────────────────────────────────┘
                                   │ wrangler deploy (assets-only Worker, ADR-002)
                                   ▼
                       Cloudflare edge — codedatatools.com
```

Principles: static first (ADR-001); hydrate only what is interactive; engines are pure and lazy; one registry drives everything (ADR-007); no backend.

## 2. Repository structure (roadmap, including future files)

```text
/
├─ README.md  AGENTS.md  CLAUDE.md
├─ docs/                         # this documentation set
├─ public/
│  ├─ favicon-light.svg  favicon-dark.svg  apple-touch-icon.png  og-default.png
│  ├─ _headers  _redirects       # copied verbatim into dist/ (DEPLOYMENT.md)
│  └─ .assetsignore
├─ src/
│  ├─ registry/                  # implemented in Prompt 05 (ADR-031)
│  │  ├─ types.ts                # ToolDefinition, CategoryDefinition (plain TS, no schema library)
│  │  ├─ categories.ts
│  │  ├─ tools/<id>.ts           # one file per tool, metadata only, auto-discovered
│  │  ├─ index.ts                # loads tools (import.meta.glob, eager — metadata only)
│  │  ├─ queries.ts              # published-only selectors, counts, search records
│  │  ├─ routes.ts               # buildSlugRoutes() for [slug].astro
│  │  ├─ validate.ts             # pure rules (tests, check:registry, build)
│  │  ├─ project-env.ts          # filesystem facts + assertValidRegistry() (build time)
│  │  └─ engines.ts              # lazy engine loader contract (tool islands only)
│  ├─ engines/
│  │  └─ json-minify/            # pure: index.ts, scanner.ts, worker.ts (ADR-024), *.test.ts, *.property.test.ts
│  ├─ workspace/                 # framework-free controller, runner, exposeEngine() helper
│  ├─ islands/                   # UI bindings in the ADR-004 framework (React baseline)
│  │  └─ workspace/             # ToolWorkspace.tsx, CodeEditor.tsx, mount.ts and UI helpers
│  ├─ components/                # static .astro: Header, Footer, Breadcrumb, ToolList, GuideList,
│  │                             #   Badge, Button, DocArticle, RelatedTools, AdSlot, Icon, Logo
│  ├─ layouts/                   # BaseLayout and ToolLayout (Prompt 10)
│  ├─ layout/navigation.ts       # registry-driven header/footer model (Prompt 07)
│  ├─ layout/discovery.ts        # homepage/directory/category data (Prompt 08)
│  ├─ dev/fixture-registry.ts    # DEV-ONLY full catalogue fixture (never imported by production code)
│  ├─ content/
│  │  ├─ config.ts               # collection schemas (ADR-022)
│  │  ├─ tools/json-minifier.md
│  │  └─ guides/json-minification.md
│  ├─ seo/                       # site/meta/jsonld/readiness/site-pages/redirects (Prompt 06, SEO.md §13)
│  ├─ lib/                       # prefs.ts, theme.ts and search.ts
│  ├─ pages/
│  │  ├─ index.astro  tools.astro  [slug].astro  guides/[slug].astro
│  │  ├─ about.astro  privacy.astro  terms.astro  contact.astro  changelog.astro  404.astro
│  │  ├─ sitemap.xml.ts  robots.txt.ts  search-index.json.ts
│  └─ styles/global.css          # Tailwind v4 + @theme tokens (DESIGN.md §3)
├─ extension/                    # Chrome and Edge extension (ADR-100), built by scripts/build-extension.mjs
├─ tests/
│  ├─ e2e/                       # Playwright specs incl. axe
│  ├─ seo/                       # built-HTML checker tests
│  └─ fixtures/                  # JSON corpora, large-file generators (generated, not committed if large)
├─ scripts/                      # check-seo.ts, check-links.ts, bench-json-minify.ts
├─ wrangler.jsonc
├─ astro.config.mjs  tsconfig.json  eslint.config.js  .prettierrc  package.json  pnpm-lock.yaml
└─ .github/workflows/ci.yml  deploy.yml
```

Do not create folders before a task needs them (no empty abstractions).

## 3. Rendering model

| Page | Rendering | Browser interactions |
|---|---|---|
| `/` | Static | ThemeToggle, CommandPalette (on interaction; also lists recently used tools and favorites) |
| `/tools` | Static full list | Text filter, favorites only, FavoriteButtons (progressive enhancement; list works without JS) |
| `/<category>` | Static | FavoriteButtons |
| `/<tool>` | Static header, docs, related tools, JSON-LD | ToolWorkspace mounted from an external module (ADR-036), FavoriteButton |
| `/guides/<slug>` | Static | none beyond header |
| `404` | Static | CommandPalette |

`ToolLayout` renders the tool heading, description, favorite, workspace slot, hidden ad marker and documentation slot as static HTML. The Prompt 10 fixture reserves 420 px in a placeholder. An external bundled script calls `mountWorkspace` (`createRoot`) to render the controls and editors. Prompt 11 binds the draft JSON Minifier to the same tool route in the dev server and isolated fixture build. The discovery pages use small TypeScript scripts (ADR-035).

"Recently used" and favorites are client-only state, shown in the command palette. No content that matters for SEO depends on it.

## 4. Registry

### 4.1 Implemented contracts

`src/registry/types.ts` defines `ToolDefinition`, `CategoryDefinition` and `Registry` (ADR-031). Each tool file contains declarative metadata. `engine.module` names its implementation folder and `engine.worker` selects `never`, `threshold` or `always`. Drafts can omit the binding. Option controls and provisional limits currently live in `WorkspaceConfig`. The registry accepts only the `local` privacy class.

`src/registry/engines.ts` provides a lazy Vite glob for engine modules. The workspace receives a tool-specific worker factory and optional inline engine. The dev fixture and the JSON Minifier supply separate engine and worker bindings. Listing pages import registry metadata and selectors.

### 4.2 Validation (build-failing)

Implemented in `validate.ts`, executed by `pnpm check:registry` and a Vitest test:

- Unique `id`, `slug`; no collision with category slugs or reserved paths (ADR-008); slug regex `^[a-z0-9]+(-[a-z0-9]+)*$`.
- Referenced categories, related tools and grouped tools must exist. Selectors omit draft destinations when rendering links.
- Published tool has: content entry, engine module (+ `worker.ts` unless `worker: 'never'`), `seo.title`, `seo.description`, at least one reference, a `lastMeaningfulModified` date. Fewer than 3 published related tools is a **warning**, not an error (early in the roll-out few related tools exist). Title/description length and uniqueness checks belong to `check:seo` (Prompt 06).
- When its primary category defines task groups, each published tool appears in exactly one `taskGroup` of its primary category.
- `featured` is a flag that only takes effect when published: drafts may carry it, and every query filters to published tools (no validation error). Same for related-tool links to drafts — allowed in data, never rendered.
- Categories get a route only when they have ≥1 published member; a draft-only category is invisible.
- Validation runs in three places: `pnpm check:registry` (CI), unit tests with fixtures, and `getStaticPaths` of `[slug].astro` (an invalid registry fails `astro build`).
- Aliases unique across tools (warn) and never equal to another tool's name (error).
- Published engines require `index.ts`, a `*.test.ts` file and, for worker-enabled tools, `worker.ts`. The build also requires approved documentation with a reviewer and date and checks for placeholder prose (ADR-032). Production indexability has a separate template-readiness gate.
- Canonical URLs (`https://codedatatools.com/<slug>`) are unique across tools, categories, guides and static pages; `previousSlugs` never collide with live slugs.
- Count test: rendered counts in built HTML (home, `/tools`, category badges, header placeholder) equal registry selector values (ADR-026).
- Draft exclusion test: no draft ID or slug appears anywhere in `dist/` (HTML, `search-index.json`, `sitemap.xml`, `_redirects` targets). `getStaticPaths` reads only `getPublishedTools()`.

### 4.2a Responsibilities (what does NOT go in the registry)
| Concern | Lives in | Not in registry because |
|---|---|---|
| Public metadata, publication status, aliases, SEO title/description, relations | `src/registry/` | — (this is the registry) |
| Category definitions and task groups | `src/registry/categories.ts` | — |
| Processing implementation | `src/engines/` | Must not be bundled with metadata |
| Workspace UI | `src/islands/`, template renderers | Registry names a template ID only |
| Documentation prose, examples, FAQs | `src/content/tools/` | Human-authored, reviewed separately |
| Advice on category pages | `src/content/categories/` | Optional, one file per category id; statements are checked in `tests/unit/category-content.test.ts` |

### 4.3 Derived data (never hardcoded)
Published-only selectors in `src/registry/queries.ts` feed routes, counts, navigation, related links and the search index. The SEO page manifest supplies sitemap entries.

## 5. Tool workspace

### 5.1 Layers

`src/islands/workspace/ToolWorkspace.tsx` binds editor events to `src/workspace/controller.ts` through `useSyncExternalStore`. The controller requests work from `runner.ts`. The fixture exercises the same runner with a synchronous engine and a dedicated module worker.

### 5.2 State and statistics

An edit makes the input dirty. A manual action or debounce starts processing. A completed run enters `success` or `invalid`. Cancellation enters `cancelled`, and a timeout or runtime error enters `failed`. Clearing the editor restores `empty`. Edits or option changes increment the revision. The controller checks both run ID and revision before applying a result. Only fresh successful output can be copied or downloaded. Invalid input clears the output. The controller measures UTF-8 byte counts, savings and elapsed wall time including the worker round trip.

### 5.3 Engine contract

`src/workspace/contracts.ts` defines `Engine<O>(input, options, ctx)` as a synchronous function returning `EngineResult`. Engines return diagnostics for invalid input. Diagnostics carry a stable code, severity, message, UTF-16 offset and one-based line and column. An optional fix contains text edits applied as one undoable editor transaction. `ctx.progress(done, total)` reports worker progress.

### 5.4 Web Workers and limits

The runner creates a per-engine worker on demand. `exposeEngine` handles `run` requests and returns `progress`, `result` or `error` messages with the request’s run ID. Successful workers can be reused. Cancellation, superseding an active worker run, crashes and timeouts terminate the worker. Inline execution is synchronous. Inputs above the threshold use a worker, as do smaller inputs when only a worker binding is supplied.

`src/workspace/limits.ts` owns the provisional defaults from ADR-036. The defaults are 20 MB of input, no update while typing above 1 MB, an inline/worker threshold of 256 KiB and a worker timeout of 30 s; most text tools set 25 or 50 MB and 120 s in the registry (ADR-120). Opening, pasting and changing a setting start a run at any size. Debounce is 300 ms, colors and undo stop at 50,000,000 UTF-16 units and a result is shown up to 100,000,000. T2.4 benchmarks the first real engine before setting its limits.

### 5.5 Editors
`CodeEditor.tsx` creates a CodeMirror 6 view inside an open shadow root so its styles use constructable stylesheets under `style-src 'self'` (ADR-036). It supports plain text or JSON, line numbers, wrap, selectable read-only output and diagnostic navigation. Find and replace loads on first use, and sections fold by indentation (ADR-070). Tab moves focus between controls. `check:build` follows imports from discovery HTML to guard against editor code loading on those routes.

### 5.6 Minimum shared workspace (build only this for Prompt 10–11)
Built now (needed by JSON Minifier and Wave 1 transform tools): controller (state machine, staleness, revisions), runner (main thread/worker, cancel), editor factory (CodeMirror view config), `transform` renderer (action bar, options from `OptionSpec`, input/output panels, status bar, diagnostics banner, mobile tabs), clipboard/download/upload helpers, live-region announcer.
Not built until a second real tool needs it: `generate`, `compare`, `form-convert`, `regex`, tree viewer, multi-file input, drag-to-reorder, plugin hooks.
Handover: `src/client/tool-page.ts` starts the workspace and swaps in another tool's page (ADR-073). A workspace that can start with a given text calls `useHandover`.
Extension rule: specialised tools (JSON Diff, JSON Viewer, Regex Tester, generators) get their own renderer under `islands/templates/` that **reuses** the controller/runner/editor factory as needed or replaces them entirely; they never add flags to the `transform` renderer. A tool may also ship a fully custom island if no template fits; the page layout (header, docs, related tools, ad slot) is unchanged.

## 6. Client state

| Key (`localStorage`) | Value | Notes |
|---|---|---|
| `cdt:theme` | `"dark"`, or no key for light | ADR-064 |
| `cdt:favorites` | `{"v":1,"ids":ToolId[]}` (max 100) | Unknown/unpublished IDs dropped on read (implemented Prompt 09, `src/lib/prefs.ts`) |
| `cdt:recent` | `{"v":1,"items":[{ id, t }]}` (max 10, most recent first) | `t` = epoch ms of a real tool-page visit; "Clear history" removes key |
| `cdt:directory` | `{"v":1,"view":"grid"\|"list"}` | No longer read or written (ADR-077); may remain from earlier visits |
| `cdt:consent` | `{"v":1,"analytics":boolean,"t":ms}` | Answer to the analytics question; a yes is ignored after 180 days (`src/lib/consent.ts`, ADR-066) |
| `cdt:ws:<toolId>` | `"true" \| "false"` | The **Update as you type** choice ("Compare as you type" in the diff tools), written only when the user changes it. Without a saved choice it is on, in the diff tools off (`src/workspace/auto-preference.ts`, ADR-080). Wrap stays in memory. |
| `cdt:opts:<toolId>` | JSON of the menu, switch and number settings that differ from the default | Never a setting with free text. Checked on read; **Reset options** removes it (`src/workspace/remembered-options.ts`, ADR-071) |

`src/lib/prefs.ts` and `src/lib/theme.ts` validate stored preferences and handle unavailable storage. The workspace keeps input and output in memory.

## 7. Search
The build emits `/search-index.json` from published tools and categories. The command palette fetches it on first use and ranks matches with `src/lib/search.ts` (ADR-035). Search terms stay in memory.

## 8. SEO engine
`src/seo/` builds `<head>` from registry + content: title, description, canonical, robots, OG/Twitter, JSON-LD. Pages never hand-write meta tags. Spec: SEO.md.

## 9. Advertising component
`AdSlot.astro` emits a hidden, zero-height marker for `below-workspace`. `ToolLayout` places it after the entire workspace and before documentation. Ad code and reserved space belong to a future phase (ADR-012).

## 10. Extensibility rules
- New tool of an existing template: registry file + engine + content. No changes to layouts/islands.
- New template: only when ≥2 real tools need it (TOOLS.md §2). Added as a new `TemplateId` + renderer; existing templates untouched.
- Cross-cutting changes (header, SEO engine) require running the full E2E + SEO suites.

## 11. Scalability assessment (1 → 500 tools)
No numbers are assumed; each row names how it is measured.

| Dimension | 1–40 tools | 217–500 tools | Bottleneck & measurement |
|---|---|---|---|
| Static build time | Trivial page count | Hundreds of pages + content collection; still static | Track `astro build` duration in CI logs per PR; alert on step-change |
| Per-page JS | Independent of catalogue size (engines lazy, per page) | Same | Bundle report per page type in CI (TESTING.md §6) |
| Shared JS growth | Shared chunks may accumulate when libraries are imported from common code | Risk grows | CI check: shared chunk sizes vs budget; engines must not be imported from `lib/` or layouts |
| Search index | Small JSON | Grows linearly (~one short record per tool) | Measure gzip size of `search-index.json` each build; budget proposal ≤ 50 KB gzip before considering sharding |
| Registry maintainability | One file per tool | Same; categories file grows | Validation runtime; lint rule on file shape |
| Routes | One `[slug]` route | Same; collision validation | Registry validation |
| Documentation | Human review per tool | Review throughput is the real limit | Track published-vs-draft backlog |
| Dependencies | Few | Many tool-specific libs | Each lib only imported by its engine; `pnpm why` review in Prompt 20 |
| Tests | Full E2E per PR feasible | Full matrix too slow per PR | PR runs E2E for changed tools + global smoke; nightly runs full matrix (TESTING.md §7) |
| Deployment | Asset upload | More files; static asset count limits per Worker version must be checked against Cloudflare's documented limits at Prompt 23 | Wrangler upload output |
| Developer productivity | Template reuse | Same, if templates don't sprout flags | Adding a tool touches only registry file, engine folder, content file, tests (+ worker entry); CI warns when a tool PR edits shared files |

Conclusion: no backend, database, plugin framework or event bus is needed at any of these sizes. The limiting factors are human documentation review and CI runtime, not the architecture. **Prompt 12 scalability audit:** verified linear/flat bundle isolation (`MinifierWorkspace` 121.4 KiB gzip only loads on tool page; worker 2.1 KiB gzip; search index 7.7 KB gzip at 217 tools). Before implementing multiple Prompt 13 `transform` tools, extract the `[data-share]` listener from `MinifierWorkspace.astro` into a shared helper/layout script and generalise a registry-driven workspace wrapper to avoid duplicating ~45-line Astro mount wrappers per tool.

## 12. Explicitly rejected / deferred
A service worker was on this list until ADR-104. Microservices, server functions, database, CMS, i18n routing, IndexedDB, global state libraries, CSS-in-JS, component libraries (Radix/shadcn) — rejected for v1 as unnecessary weight; revisit with an ADR if a concrete need appears. Headless accessible primitives may be reconsidered for the command palette if the custom implementation fails manual a11y testing.

The minifier gets its limits from its registry entry. Results above the preview limit are shown in part and remain available for export. Worker disposal, editor remount and controller cleanup release the previous session on explicit Reset.
