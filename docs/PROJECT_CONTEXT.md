# CodeDataTools | Product and architecture context

Planning snapshot from the supplied reports through Prompt 13J, 16 December 2026. Current state: TASKS.md. Verify the checkout before relying on this snapshot.

## Purpose and founder priorities

Build a fast, uncluttered collection of developer utilities for codedatatools.com. The first task should be immediately usable. Users paste or drop data, process it locally, inspect diagnostics and copy or download the result. Public explanations help users solve the same task. The site should earn repeat use through correctness, usability and trust.

- CodeBeautify's JSON Minifier was an early product reference. Use CodeDataTools' own design, words, code, sample data and assets. DevToolMint and ToolSyntax are abandoned names. Older mockups may use a prior name.
- The founder wants direct, evidence-based critique, concise copyable prompts, little formatting, explicit changes to scope and no automatic agreement. State the weakest assumption, distinguish evidence from estimates and recommend one next action. Avoid recurring upsells and cosmetic review loops.
- Keep the original logo and provenance intact. One source produced light/dark symbols. White replaces six dark tiles on dark surfaces, mint #05FCC0 remains. Production uses the original artwork with the squares at 95% and the original lettering (ADR-065). Check D15/D16 and DERIVATIVES.md before changing wordmark paths, metadata or social assets.
- Local design/mockups contains the design reference. Six workspace states cover desktop, mobile, dark, empty, invalid and ad-free. Other exports cover home, directory, category and global search. Preserve the actual app's approved refinements when an old mockup disagrees. No external Stitch edits implied.

## Architecture and reasons

| Concern | Last reported decision and purpose |
|---|---|
| Rendering | Astro static build with TypeScript strictest and Tailwind. Public documentation delivered as HTML. React 19 is reserved for interactive workspaces to keep discovery pages small. Confirm exact versions in package.json and lockfile. |
| Routing | Flat paths for tool/category via src/pages/[slug].astro. Canonical https://codedatatools.com, no trailing slash. Registry owns engine, metadata, related links, privacy, status and prior slugs. Never hardcode catalogue counts. |
| Discovery | List each tool once under its primary category. Category counts include secondary memberships. Empty categories stay unavailable. Search and preferences use plain TS, index fetched on demand. Ctrl/Cmd+K must respect editor focus. |
| Presentation | Self-hosted Inter and JetBrains Mono, Material Symbols SVG, shared tokens and primitives. Preserve contrast corrections, focus states and 320px reflow. Light theme by default; a small same-origin script applies a saved dark choice before paint (ADR-064). |
| Mounting | ADR-036 external React mount avoids CSP-incompatible inline output observed with client:only. WorkspaceHost.astro reserves space and loads the current tool. CodeMirror 6 uses a shadow root. Keep scripts external and test strict CSP. |
| Processing | Shared typed contracts, controller, runner, per-engine worker host and lazy loaders. runId and revision guards reject late replies. Cancel, crash, timeout or supersession terminate the old worker. Export requires current successful output. |
| Data | Browser-local processing. Never place user payloads in URLs, requests, analytics, persistent storage or logs. Canonical Share contains no input. Favorites/recent IDs and timestamps, theme, directory view and explicit tool preferences may persist. Blocked storage should degrade gracefully. |
| SEO | One readiness manifest for metadata and sitemap. Preview stays crawlable with page and header noindex. Production requires PUBLIC_SITE_ENV=production, final template and ready content. 404 stays noindex with no canonical. Verify redirects, initial documentation and safe JSON-LD. |

## Behavior that should survive a model change

- States include empty, dirty, processing, success, invalid, cancelled and failed. Never export stale output after edits or option changes. Keep undoable actions distinct. Clear and reset have different history semantics. Reset releases references without promising secure erasure.
- Tools update as you type until the visitor turns it off (ADR-080; the diff tools wait for the button). Persist only an explicit choice. Input wrap off, output wrap on, line numbers on. Preserve spelling of non-ASCII, escapes, large integers, -0, exponents, key order and duplicate keys. No silent sorting, deletion, repair or non-ASCII conversion. A duplicate key triggers a warning with location. An explicit trailing comma fix should run again even in manual mode.
- Formatter supports two spaces by default, four spaces and tabs. One indentation control appears in the desktop toolbar and moves into Options on narrow screens. Report expansion or savings honestly. Keep {} and [] compact.
- Both transform engines use an iterative token scanner. Parsing to ordinary JS objects and serializing again can discard duplicates, change order and round numbers. BOM removal and normalized editor line endings affect byte comparisons. Test preservation of token spelling, not byte identity with an uploaded file.
- Prefer task-specific words. Header uses “Search tools...”. No repeated free/no-login/privacy badges. Keep a short processing disclosure, a data-handling link, meaningful examples and expandable troubleshooting. Avoid duplicate hidden controls.
- Search preferences are per browser. History can reveal which tools a user visited. Document clearing behavior and be precise about storage in privacy copy.

## Changes reported in 13A–13E

Read ADR-039, TESTING.md §15, RISKS.md T7 and the JSON category audit test in the checkout. No new dependencies reported. Under src/engines/json-shared, location.ts tracks one-based lines and code-point columns. scan.ts gained a validate mode with counts and warnings and no output chunks. ast.ts provides an iterative parseJsonAst for lossless tree consumers. Check memory limits before building large trees.

ToolWorkspace now supports report/editor outputs, plain/JSON languages, upload extension handling and navigable change notices. The staged loader list contains twelve route-specific islands. Viewer uses a tree and Diff uses a comparison view. Preserve their keyboard semantics, focusable scroll areas, file labels, selected-row contrast and linked mobile tab IDs. Escape's optional non-ASCII conversion belongs to Escape alone. The Minifier still preserves literal spelling.

## 13F–13J supersedes earlier publication counts

Fifty tools, twelve guides and four legal and site pages are published in the repository (2026-12-23). HTML Minifier remains a draft (ADR-042). Eligible future drafts appear with badges in development only. Isolate full-catalogue fixtures from ordinary development, preview and production. Keep yaml and sax test-only. Preserve Repair change totals and undo, CSV path disambiguation, exact Diff exponents, Viewer DOM focus and TypeScript naming performance. Read the 13J evidence summary before planning.
