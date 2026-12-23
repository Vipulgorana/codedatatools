# Architecture Audit — Prompt 02

Date: 2026-12-15 · Scope: all Phase 0 documentation · Mode: documentation-only, Stitch read-only. This report summarises findings and points to the corrected authoritative files; it does not restate them.

## 1. Audit scope
Technical correctness, solo-developer practicality, cost, performance, security/privacy, SEO/AEO, accessibility, scalability (1→500 tools), Stitch design alignment, roadmap and agent instructions.

## 2. Documents inspected
All exist and were reread in full on disk: `README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/PRD.md`, `ARCHITECTURE.md`, `DESIGN.md`, `TOOLS.md`, `SEO.md`, `AEO.md`, `SECURITY.md`, `TESTING.md`, `DEPLOYMENT.md`, `TASKS.md`, `DECISIONS.md`, `RISKS.md`. Additional file found: `docs/check_list.txt` (founder's Prompt 00–26 roadmap) — not created by Phase 0, now referenced as the governing roadmap; not modified.

## 3. Stitch screens inspected
`get_project` on `5490626456366120637`: same 12 screen instances + design-system node, `updateTime` 2026-12-15T06:05:38Z — unchanged since discovery, so the HTML and design-system data retrieved in Prompt 00 (all 12 screens, full design spec) remain current. Logo SVG geometry was re-analysed from retrieved HTML (light and dark homepage variants). No write tools were called.

## 4. Verification limitations
- **No screenshots**: Stitch returned none; all visual verification is from HTML/spec text. Pixel-level fidelity remains unverified until T0.4.
- Compatibility claims verified against official docs where searched (Cloudflare static assets/HTML handling/404, Tailwind+Astro, Google software-app structured data, Vite worker format); others (CodeMirror CSP behaviour, candidate library worker compatibility, Cloudflare plan limits) are recorded as checks for their prompts.
- No benchmarks were run (no code exists); all thresholds remain pending measurement.
- Keyword/commercial data: none available.

## 5. Executive assessment
The Phase 0 architecture is sound in shape: static-first, registry-driven, lazy engines, no backend. The audit found **no P0 issues** — nothing unsafe would be built by following the documents, and the launch privacy posture (no third-party scripts) is correct. It found **six P1 issues**, the most important being: (1) Phase 0 silently replaced the founder-approved React with Preact; (2) the task plan did not match the founder's prompt roadmap; (3) effort was materially underestimated; (4) 39 of 40 tools lacked specifications; (5) the generic-worker design conflicted with Vite's default worker format. All but one P1 are corrected in the documents; the remaining one (keyword research timing) needs a founder decision.

## 6. Findings by severity
Status: **Resolved** = documentation corrected; **Outstanding** = needs founder decision (recommendation recorded).

| ID | Sev | Files | Problem → correction | Status |
|---|---|---|---|---|
| AUD-01 | P1 | DECISIONS ADR-004, README, ARCHITECTURE, TESTING | ADR-004 made Preact the default, replacing a founder-approved stack item without approval. → React restored as approved baseline; Preact is a measured recommendation; founder decides after spike, before Prompt 07; Prompt 03 installs no island framework. | Resolved (decision outstanding, deadline Prompt 07) |
| AUD-02 | P1 | TASKS, PRD, AGENTS, CLAUDE | Phases/releases (R1 launch after "wave 1") did not map to the founder's Prompt 00–26 sequence (launch at Prompt 23). → TASKS rewritten per prompt; PRD release plan aligned; agents told the prompt number defines the phase. Earlier-launch option recorded as D14; Prompt 13 split recommended, not applied. | Resolved |
| AUD-03 | P1 | TASKS, RISKS | Estimates inconsistent and low: task tables summed to ~240–305 h for Prompts 03–12 alone, while the founder's provisional 148–259 h was for the whole roadmap and Phase 0 said "4–6 months". → Recomputed bottom-up: ~845–1,365 h for the full catalogue; ~450–650 h for a reduced launch option. | Resolved |
| AUD-04 | P1 | DECISIONS ADR-028, RISKS | Keyword research at Prompt 26 means all 40 tools are built before demand is validated. → Recommend a research pass before Prompt 13. | Closed 2026-12-22: not followed; first pass done in Prompt 26 |
| AUD-05 | P1 | TOOLS §6 | Only JSON Minifier had a specification; 39 tools lacked inputs/outputs/options/edge cases/errors/security/tests/docs requirements. → Spec card added for every tool; `tree` template added. | Resolved |
| AUD-06 | P1 | ARCHITECTURE §5.4, DECISIONS ADR-024 | One generic worker importing engines by key conflicts with Vite's documented default `worker.format: 'iife'` (no runtime chunk loading) → would bundle every engine or need non-default config. → Per-engine worker entries with a shared `exposeEngine` helper; message protocol specified. | Resolved |
| AUD-07 | P2 | SEO §4, ADR-025 | `WebApplication` markup on tool pages: Google's software-app feature requires `aggregateRating` or `review`, which we won't fabricate → Search Console errors, no benefit. → Removed; tool pages emit `BreadcrumbList` only. | Resolved |
| AUD-08 | P2 | ADR-026, ARCHITECTURE | Counting for multi-category tools undefined. → Total = unique tools; category count includes secondary memberships; sums never shown as totals. | Resolved |
| AUD-09 | P2 | ARCHITECTURE §4.2 | Registry validation lacked: engine existence, orphan content, duplicate canonicals, rendered-count test, draft exclusion across all of `dist/`. → Added. | Resolved |
| AUD-10 | P2 | ARCHITECTURE §4.1 | "Generated" engine map implied a codegen step. → `import.meta.glob` lazy map; registry restricted to type/constant imports with a bundle check. Registry responsibilities table added (§4.2a). | Resolved |
| AUD-11 | P2 | ADR-015, SEO, DEPLOYMENT | Trailing-slash behaviour unverified. → Verified against Cloudflare docs: default `auto-trailing-slash` + `build.format: 'file'` serves `/json-minifier`; variant redirects are **307**; acceptable with canonical tags; preview check retained. | Resolved |
| AUD-12 | P2 | DESIGN §6 | WCAG 2.2 AA additions missing: 2.4.11 Focus Not Obscured (sticky header/bar), 2.5.7 Dragging Movements (resize separator), reflow; automated vs manual split absent. → Added. | Resolved |
| AUD-13 | P2 | TOOLS §5.2 | NDJSON not distinguished (Stitch docs mention NDJSON use case). → Explicitly unsupported; specific error hint; docs wording rule. | Resolved |
| AUD-14 | P2 | ADR-009 | Reuse of a mature tokenizer not evaluated. → Evaluation step with acceptance criteria (strict mode, raw text, iterative, JSONTestSuite) before building in-house. | Resolved (evaluation at Prompt 11) |
| AUD-15 | P2 | TESTING §8 | No requirement→method→expected→release-blocking matrix. → Added; meaningless-test rule (AGENTS R15). | Resolved |
| AUD-16 | P2 | AGENTS §1a, R15–R17, CLAUDE | No documentation precedence/conflict policy; no ADR rule; audits could be mistaken for the place to do testing. → Added. | Resolved |
| AUD-17 | P2 | TESTING §6 | Budgets assumed Preact; no complex-tool budget; page-load vs processing performance conflated. → Budgets per framework option, complex-tool rule, two performance types separated. | Resolved |
| AUD-18 | P2 | ADR-027, SECURITY §7 | Astro's default `inlineStylesheets: 'auto'` would inline CSS and violate `style-src 'self'`. → `'never'` + build check for unexpected inline code. | Resolved (verified, ADR-027) |
| AUD-19 | P2 | DESIGN §3.7 | "Nine-module" logo geometry undocumented. → Verified from SVG: 3×3 grid rendered by 7 paths (4 corners, 2 joined pairs, mint centre); dark variant matches spec derivation. | Resolved |
| AUD-20 | P2 | ARCHITECTURE §11, TESTING §7 | Full per-tool E2E on every PR does not scale to 217–500 tools. → Changed-tools + smoke on PR; full matrix nightly; scalability table with measurement methods. | Resolved |
| AUD-21 | P2 | TOOLS deferral table, RISKS D13 | High correctness-risk tools (JSON Repair, HTML Minifier, JSON to TypeScript) had no explicit deferral recommendation. → Recommendations + consequences recorded; nothing removed. | Closed 2026-12-22: HTML Minifier deferred (ADR-042), the other two built |
| AUD-22 | P3 | AEO §1 | No stance on `llms.txt`/emerging conventions. → Not required; optional experiment. | Resolved |
| AUD-23 | P3 | DEPLOYMENT §2 | Preview URLs need the Worker preview/`workers.dev` setting; paid-plan dependency not stated. → Noted; no paid feature required (verify at Prompt 23). | Resolved |
| AUD-24 | P3 | README, TASKS, CLAUDE | `docs/check_list.txt` roadmap not referenced; stale task IDs after restructure. → Referenced; legacy phase mapping added; references updated (`T1.9`→`T1.9a/b`, `T6.x`→Prompt 25). | Resolved |

Considered and **not** raised as findings (already correct): no third-party scripts at launch; `noindex` not done via robots.txt; draft pages not built; content in static HTML; no FAQ/HowTo markup; CSP `connect-src 'self'`; ads deferred and not a launch prerequisite.

## 7. Corrections applied
See the Modified files list in the final summary and the "Resolved" rows above. New ADRs: 024–028. Amended ADRs: 004, 009, 012 (deadline), 015.

## 8. Technology stack evaluation
| Item | Needed? | Verdict |
|---|---|---|
| Astro (static) | Core | Keep. Verified static deploy path on Cloudflare without adapter. |
| React | Islands | Approved baseline; Preact evaluated by spike (ADR-004). Must not hydrate static content. |
| TypeScript strict | Core | Keep. |
| Tailwind CSS v4 | Styling | Keep; official Vite-plugin route for Astro. |
| CodeMirror 6 | Editors | Keep; lazy-loaded on tool pages only; CSP style handling to verify (Prompt 10). |
| Lucide | Icons | Not recommended — changes approved visuals; Material Symbols as SVG (ADR-005, founder before Prompt 04). |
| Fuse.js | Search | Deferred; in-house ranker sufficient at this scale (ADR-006). |
| Web Workers | Processing | Keep; per-engine entries (ADR-024); not a security boundary. |
| localStorage | Prefs | Keep; IDs/preferences only. |
| IndexedDB | — | Deferred; no use case. |
| Vitest, fast-check, Playwright, axe-core, Lighthouse CI | Testing | Keep (dev-only). |
| ESLint, Prettier, pnpm, GitHub Actions | Tooling | Keep. |
| Cloudflare Workers Static Assets | Hosting | Keep; assets-only Worker; no paid features required. |
No duplicates found among dependencies. Tool-specific libraries remain candidates evaluated per prompt.

## 9. Architecture scalability assessment
ARCHITECTURE.md §11. Summary: architecture holds to 500 tools without backend/plugins; bottlenecks are documentation review throughput, CI duration and shared-chunk growth — each with a named measurement. Adding a tool touches only its registry file, engine folder (+ worker entry), content file and tests.

## 10. Tool catalogue assessment
TOOLS.md §3 and §6. All 40 now have spec cards. Deferral recommendations: JSON Repair, HTML Minifier (correctness), JSON to TypeScript (effort). Encoder/decoder pairs: distinct intent plausible but unverified (ADR-016, decide by Prompt 15). Demand unverified for every tool.

## 11. SEO and AEO assessment
Strategy is consistent with documented practice: static HTML, self-canonicals, real 404, registry-driven sitemap, no robots-based de-indexing, no parameter variants. Corrections: structured data scope (AUD-07), initial-HTML content check (SEO.md §4a), filter/pagination handling, 307 note. AEO is framed as useful content; speculative techniques labelled; no llms.txt requirement.

## 12. Security and privacy assessment
Threat model adequate. Added an explicit "what third-party JS could access" table and the selected launch architecture with its limitations (SECURITY.md §4). Decision stands: launch without ads/analytics; ads only after ADR-012. Same-origin iframes and workers are explicitly not isolation.

## 13. Performance and accessibility assessment
Budgets now conditional on ADR-004 data and split into page-load vs tool performance (TESTING.md §6). Accessibility: WCAG 2.2-specific criteria added; contrast failures (input boundaries, one text pairing, warning text) remain an open design decision (D1, before Prompt 04).

## 14. Testing strategy assessment
Adequate after adding the release-blocking matrix (TESTING.md §8), independent-fixture rule and CI scaling split. Highest-value tests: JSONTestSuite + properties for the reference tool; network-assertion and CSP-violation E2E for privacy.

## 15. Revised roadmap and estimates
TASKS.md (per prompt). Full catalogue ≈ 845–1,365 h; foundation + minifier ≈ 240–305 h; reduced launch option ≈ 450–650 h. Not optimistic; re-estimate after Prompt 12.

## 16. Outstanding decisions
See RISKS.md "Decision deadlines by prompt". Only **licence/repository visibility** is needed before Prompt 03 (a safe default is documented).

## 17. Remaining risks
RISKS.md register; new T13 (schedule), T14 (late demand validation), T15 (AI tests asserting mocks).
- Development blockers: none for Prompt 03; ADR-004 blocks Prompt 07; ADR-005/D1 block Prompt 04.
- Release blockers: legal review (Q5), manual accessibility pass, screenshots-based visual review, Prompt 19–22 audits.
- Monetisation blockers: ADR-012, consent (Q3), AdSense approval.

## 18. Phase 1 readiness
**CONDITIONAL PASS.** Prompt 03 (repository initialization) can begin: its only decision (licence/visibility) has a documented safe default, and Prompt 03 deliberately installs no island framework. Decisions with later deadlines must be made before Prompts 04, 05 and 07 as listed in RISKS.md.
