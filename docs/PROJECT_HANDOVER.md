# Start here | CodeDataTools handover

> **Historical (December 2026).** The handover is finished and the work is far past Prompt 13J. Counts, states and next steps below describe 2026-12-16, and the repository is no longer private. Current state: TASKS.md.

Version 3 | Snapshot through Prompt 13J, 16 December 2026. The founder is migrating planning and prompt generation. This archive contains the historical 13A–13E report and a summary of the later 13F–13J report in evidence/ and six Markdown notes derived from the project conversation, founder-supplied screenshots, agent reports and the original roadmap PDF. It does not include the repository, credentials, mockups, full conversation or a signed approval record. No application tests were run in preparing this package.

## Safe transfer

1. Keep a private verified backup of the CodeDataTools project including untracked source, original design assets and local Git history. Prior reports described a nested project inside an unrelated parent repository, with no commits or remote at that time. Recheck current state. Do not assume a Git diff includes untracked files.
2. Extract into a separate staging folder. Compare names before merging the six files into the project's docs folder. Preserve newer local documents. Open the CodeDataTools root only. Keep existing AGENTS.md and applicable instructions intact.
3. For Claude Code Web, use a fresh planning session on the intended private repository and branch. Compare its commit SHA against the local checkpoint. The cloud clone cannot see local changes that were never pushed. Use a fresh planning conversation with repository read access. If using chat without repo access, attach these notes and the relevant sanitized project docs. Make unavailable evidence explicit. Exclude secrets, .env values, personal chat exports, credentials and real user inputs.
4. Paste the onboarding request below. Review the response against the checklist. Keep the original workspace and planning history until discrepancies are resolved. This handoff does not transfer account sessions or model memory.

## Paste into the new planner

    Take over planning and prompt generation for CodeDataTools. This first turn is read-only. Do not change files, install packages, run builds or tests, generate execution prompts, deploy or change publication status.
    Read AGENTS.md, then docs/PROJECT_HANDOVER.md, PROJECT_CONTEXT.md, EXECUTION_ROADMAP.md, PROMPT_GENERATION_RULES.md, SEO_RESEARCH.md and BUSINESS_STRATEGY.md. Cross-check the local TASKS, TOOLS, ADRs, DESIGN, TESTING, SECURITY, SEO, AEO and RISKS against relevant registry entries, engines, routes and tests. Inspect Git status and untracked work without modifying them. Never expose credentials.
    Report evidence with file paths and sections. Separate observations from historical reports and unknowns. Reconstruct the goal, architecture, original prompts 00–26 and later subdivisions, counts for all 40 tools, publication states and the first unfinished task. Explain the key regression fixes and acceptance criteria. Flag conflicts, missing approval evidence, external actions and unverified claims. If the repository is unavailable say so and complete the document review only. Compare the reported 13A–13J results against the historical acceptance checklist and the actual checkout. Record branch and commit SHA. Treat 13E as historical and 13J as the latest reported state. Reconcile the 20 listed URLs with the reported 21 HTML pages. Flag missing artifacts without guessing. Return separate migration, implementation and publication verdicts. Identify any work required before Prompt 14 and list all six tools. Do not repeat 13A–13J or generate Prompt 14 yet. Stop after the handoff report.

## Last reported state | verify on disk

- 40 tools across ten primary categories. All 12 JSON tools and two guides reported approved and registry-published, 28 tools draft. The review records name Founder and 2026-12-16. Verify approval scope for the actual revisions before release. The package does not independently establish consent.
- The default build was restored to noindex preview. Remote deployment, hosted CI and Google indexing are unverified. The six handover files were absent from the reported checkout. Supply this bundle to Claude separately or merge it after comparison.
- Next action is read-only reconciliation at the same Git checkpoint. Prompt 14 covers four XML and two SQL utilities. Keep keyword research open.
- Read PROJECT_CONTEXT for decisions, EXECUTION_ROADMAP for 40 tools, PROMPT_GENERATION_RULES for acceptance and recovery, SEO_RESEARCH for data, BUSINESS_STRATEGY for priorities. Keep TASKS.md authoritative for current work, DECISIONS.md for accepted ADRs, and TESTING.md for current gates. Avoid maintaining duplicate live checklists.

## Where to look

Inspect src/registry/tools, src/engines, shared scan.ts, src/pages/[slug].astro, WorkspaceHost.astro, ToolWorkspace.tsx, CodeEditor.tsx, workspaceLoaders, ToolLayout.astro, share.ts, src/content/tools, src/content/guides and src/seo/readiness.ts. Check package.json, pnpm-lock.yaml, astro.config.mjs, public/_headers, Wrangler configs, CI and Playwright projects. Resolve moved files by symbol. Earlier Node 24.14 was below a plugin's declared 24.16 minimum. Verify current pins before changing versions.

## Reference limits | see the attached report for all engine caps

| Guard | Minifier | Formatter |
|---|---|---|
| Input (since ADR-120) | 50 MB | 50 MB |
| Update while typing / shown output (since ADR-120) | 5 MB / 100 MB | 5 MB / 100 MB |
| Worker threshold | 256 KiB | 128 KiB |
| Timeout | 30 seconds | 30 seconds |
| Nesting | 100,000 | 2,500 |
| Output expansion | Removes whitespace | 200 MB (since ADR-120) checked before excessive allocation |

Keep byte limits distinct from the 1,000,000 UTF-16-unit highlight/history threshold. Large output can remain exportable without an editor preview. Verify exact boundaries in code. Test small deeply nested formatter inputs whose indentation expands rapidly.

## Regression history

- Codex interruption led to partial work. Recovery addressed focusable overflowing code examples, mobile History clipping, trailing-comma manual rerun, numeric and NDJSON diagnostics, Unicode corruption and doc parity.
- Vite React preamble error once left dev pages showing documentation but no editors. Later reports confirm dev interactions passed. Verify the actual fix in code before describing it. Preserve strict CSP.
- Workspace skeleton and font metrics/preloads addressed high cold layout shifts. Later desktop shift traced to a missing default for --cdt-split before React effects. CSS fallback 50% and matched skeleton reportedly reduced cold CLS from 0.2203 to 0.0002 in five desktop runs.
- Check mobile palette contrast after animation and editor keyboard escape. Explicit scroll focusability addressed automated findings. Manual NVDA/VoiceOver, zoom, high contrast and real iOS Safari remain open.
- Development Lighthouse 55 and SEO 58 are not production baselines. Compare optimized builds under consistent headers. Preview noindex is deliberate. Confirm failed audits individually.

## Evidence to reproduce after execution is authorized

See evidence/Prompt_13F-13J_Summary.md for the latest reported 1,287 tests, build counts, skips and local performance results. Earlier counts in the 13E report are historical.

Use the package manager pinned by the repo. On Windows use corepack pnpm if pnpm is unavailable. Verify package scripts first. Run install --frozen-lockfile, check, lint, check:registry, test, build, check:build and check:seo through pnpm. Run all three build commands in both modes. Set PUBLIC_SITE_ENV=production only for the production check, restore the prior shell environment and leave a verified noindex preview. Run test:e2e, test:e2e:fixtures, test:e2e:workspace, test:e2e:minifier, test:e2e:formatter, test:e2e:json-tools, bench:search, new suites and audit --prod --audit-level=high. Inspect opt-in CDT_PERF and CDT_SHOTS coverage.

Local review used corepack pnpm dev on http://localhost:4321/<slug>. The latest JSON fixtures used https://localhost:8793/<slug>. Confirm the actual port and start command in the checkout. Building the fixture alone may not start its server. Standard preview excludes drafts. Check headers with Wrangler. Never kill an unrelated process.

## Independent review queue

1. Count sitemap loc entries separately from HTML files. The listed public routes total 20. Verify whether a noindex 404 explains the 21st file. Check the build manifest or generated SEO checks if build output is unavailable. Never index an error page to match a count.
2. Check approval records and the reported converter parser tests, repair limit disclosure and undo, CSV column collisions and exact Diff comparisons. Preserve later fixes over historical evidence.
3. Viewer took 2.94 seconds on the reported throttled case. Review workload shape and main-thread responsiveness before treating this as an interaction baseline. Get near-limit, cancellation and reset evidence where missing.
4. Carry T29 manual accessibility and device checks, memory risk W2, T17 advisories, hosted CI, T1.9a preview, Q5 legal and ADR-028 research. Check whether the two one-tool category pages add standalone value.

## Latest reported routes

Use these slugs for dev and fixture review. All twelve are reported registry-published.

- JSON Minifier (`/json-minifier`)
- JSON Formatter (`/json-formatter`)
- JSON Validator (`/json-validator`)
- JSON Escape (`/json-escape`)
- JSON Unescape (`/json-unescape`)
- JSON to CSV (`/json-to-csv`)
- JSON to YAML (`/json-to-yaml`)
- JSON to XML (`/json-to-xml`)
- JSON Viewer (`/json-viewer`)
- JSON Diff (`/json-diff`)
- JSON to TypeScript (`/json-to-typescript`)
- JSON Repair (`/json-repair`)

## Historical fixture measurements

13E reported fixture gzip sizes of 115.8 KiB shared parts, 67.4 KiB client, 6.68 KiB ToolWorkspace, 1.25–5.74 KiB per island and 0.97–5.47 KiB per worker. Chunk sizes alone do not establish actual bytes loaded per route. Search p95 for 40/217/500 synthetic tools was 0.059/1.148/3.362 ms under Node 24.14.0. The following earlier lab data is historical.

## Historical lab baselines

Prompt 13 mobile fixture Lighthouse reported performance 100 and CLS 0 on both tools, LCP about 1.13 seconds. Common workspace about 120.7 KiB gzip plus React DOM about 66 KiB and small per-tool chunks. Discovery pages fetched no editor runtime. Throttled Chromium 4x reported Formatter 10 MiB valid 432 ms wall / 184 ms drift and Minifier 20 MiB 764 / 273 ms versus 739 / 248 previously. Repeat before declaring a trend. Timer drift is not field INP. Forced-GC main-thread heap excludes workers and native buffers. Synthetic search p95 at 217 tools was about 1.49 ms. No field traffic, ranking or current live deployment is established.

## Handoff acceptance checklist

- [ ] Planner distinguishes 27 original prompts from the added checkpoints and counts Formatter once.
- [ ] Identifies the exact next unfinished item, including partial untracked changes, and separates implementation from publication.
- [ ] Explains token preservation, expansion risk, stale result prevention, dev preamble incident and cold CLS fix using evidence.
- [ ] Distinguishes production eligibility, draft fixtures, noindex preview, remote deployment and indexing.
- [ ] Preserves search evidence and flags the KD discrepancy. Separates early research from post-launch feedback.
- [ ] Lists missing approvals, remote preview, legal work, real-device testing and unresolved audit items. No fabricated status or edits.

After verification, request one consolidated execution prompt for the remaining authorized scope. Compare it with PROMPT_GENERATION_RULES before switching planners. Maintain a dated checkpoint after each batch. Keep backups separate from this archive.
