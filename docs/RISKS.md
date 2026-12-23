# Risks, Assumptions and Open Questions

Authoritative for: risk register, assumptions and unresolved questions. Decisions themselves: DECISIONS.md.

## Decision deadlines by prompt (founder — T0.3)
| Must be decided before | Decision |
|---|---|
| **Prompt 03** | Licence and repository visibility (public vs private) — affects licence file, GitHub Issues links, Actions minutes. *Default if undecided: private repo, "All rights reserved", decision revisited before Prompt 23.* |
| ~~Prompt 04~~ | **Resolved:** ADR-005 Material Symbols; D1 contrast corrections approved and implemented; screenshots in `design/mockups/`; logo source supplied |
| Prompt 08 (resolved) | ADR-019 records founder approval of the category slug pattern and names. |
| Prompt 07 (resolved) | ADR-004 records the founder’s choice of React. ADR-035 keeps discovery interactions in plain TypeScript. |
| Prompt 08 | Q6 contact / security / request-tool mechanism; D3 homepage H1 |
| Prompt 09 | D7 palette recent searches |
| Prompt 10 | D10 mobile action bar; D8 Share semantics |
| Prompt 11 | D4 minifier option toggles |
| Prompt 13 | ADR-028 research timing; D13 deferrals (JSON Repair, JSON to TypeScript); split of Prompt 13 (TASKS.md) |
| Prompt 15 | ADR-016 encoder/decoder pages |
| Prompt 16 (recorded) | `ADR-041` / `ADR-042`: D13 HTML Minifier deferred. Accepted by the founder 2026-12-22 |
| Prompt 18 (recorded) | `ADR-045` (YAML in-house Core Schema vs `yaml@2.9.1`) & `ADR-046` (5-field POSIX cron parser vs deps): both zero-dep in-house. Accepted by the founder 2026-12-22 |
| Prompt 23 | Q5 legal review; D14 launch timing |
| Prompt 25 | Sensitive tools, CSP method and ad label (ADR-012); Q3 consent. Ad pages resolved 2026-12-22: tool pages and guide articles |

## Risk register
| ID | Risk | Likelihood | Impact | Mitigation / owner |
|---|---|---|---|---|
| K1 | **Commercial: competing against long-established incumbents with a small catalogue**; organic traffic may take many months; no keyword data yet | High | High | Keyword/competitor research (Q1) before wave ordering; focus on differentiated correctness; do not spend on infra/ads until traction data exists |
| K2 | **AdSense not approved** or approved with low RPM; tool sites with thin content are often rejected | Medium | High | Launch with substantive docs/guides; no revenue assumptions in planning; consider alternatives only after data |
| K3 | **Privacy vs ads conflict**: ad scripts can read editor contents (SECURITY.md §4) | Certain if ads on tool pages | High (trust, legal) | **Accepted by the founder 2026-12-22:** ads on tool pages (ADR-012). Honest wording before the first ad; proposed: no ads on JWT Decoder and Password Generator |
| K4 | Consent/regulatory requirements (GDPR/ePrivacy, UK, US state laws) once ads/analytics exist | High (when R3) | Medium–High | Certified CMP, legal review (Q5) |
| T1 | Island framework JS cost misses Lighthouse ≥95 on tool pages | Medium | Medium | ADR-004 spike with measured budgets |
| T2 | CodeMirror + large files: memory/jank on mobile | Medium | Medium | Benchmarks (ADR-010/023), degradation modes, hard limits |
| T3 | Heavy third-party libraries (Prettier standalone, HTML minifiers, XML parsers) blow budgets or don't run in workers | High for wave 2–3 | Medium | **Mitigated across Prompts 14/16/17/18:** shipped zero-dep in-house XML/SQL/HTML/CSS/Myers/YAML/Cron engines (`1.17–5.49 KiB` gz per island); deferred `html-minifier` (`ADR-042`) and isolated ReDoS-prone RegExp execution exclusively in a Web Worker with `2.5 s` termination (`regex-tester`) |
| T4 | `DOMParser` unavailable in workers → XML/HTML tools need JS parsers with their own correctness risks | Certain | Medium | **Mitigated for Prompt 14 XML & Prompt 16 HTML:** iterative XML 1.0 + Namespaces parser and WHATWG entity + HTML5 formatter run without `DOMParser`/`innerHTML`, disable DTD/external entities, and pass independent oracle tests |
| T5 | Trailing-slash/HTML handling on Workers static assets causes duplicate URLs or redirects | Medium | Medium (SEO) | ADR-015 verification in T1.9a; CI check of canonical vs served |
| T6 | CSP incompatibility (CodeMirror style injection, Astro inline scripts) forces `unsafe-inline` | Medium | Low–Medium | Verify in T2.5; document exceptions |
| T7 | Heuristic tools (JSON Repair, HTML Minifier, SQL Minifier) produce subtly wrong output → reputational damage | Medium | High | **Mitigated for JSON Repair (13D), SQL Minifier (14C), & CSS Minifier (16C):** conservative deterministic transforms / `restructure` off by default with strict validation. `html-minifier` deferred (`ADR-042`). |
| T8 | Content quality bottleneck: genuine per-tool docs for 40 tools need expert review time | High | High (SEO/AEO, AdSense) | Waves; publish fewer tools; reviewer field required |
| T9 | AI-assisted development drifts from conventions or fabricates results | Medium | Medium | AGENTS.md rules, CI gates, review of reports |
| T10 | Dependency vulnerabilities / supply chain | Medium | Medium | AGENTS R3, audit, pinning, minimal deps |
| T11 | Single-maintainer bus factor | High | Medium | Docs-first approach, ADRs, tests |
| T12 | Mockup–catalogue mismatch (217 tools shown vs 40) leads to UI that looks empty | Medium | Low–Medium | Design check of small-count states in T1.4a |
| T13 | Schedule: full roadmap is ~845–1,365 h vs earlier provisional 148–259 h (TASKS.md §Estimates) | High | High | Re-estimate after Prompt 12; consider D14/D13 scope options |
| T14 | Building all 40 tools before keyword validation (research at Prompt 26) | Medium | High | ADR-028 |
| T15 | AI-generated code passes tests that assert mocks rather than behaviour | Medium | Medium | AGENTS R15, independent fixtures, review |
| T16 | Unverified whether `_headers`/`_redirects` are still applied if listed in `.assetsignore`; currently not ignored, so they are publicly readable (harmless content) | Low | Low | Verify on first preview deploy (Prompt 07) |
| T17 | `pnpm audit --prod`: 3 **moderate** advisories in `css-what@7.0.0` (patched ≥8.1.0) via astro@7.5.1 → svgo@4.1.0 → css-select@6.0.0 (re-reviewed Prompt 04). Exposure: svgo runs only at build time when `.svg` files are imported as components; the project imports none (logo/icons are generated path data), and nothing reaches browsers. Advisories concern untrusted/deeply nested selectors — not a input we supply. CI gate stays high+. | Low | Low | Do not force a css-what override (major version jump could break svgo). Upgrade when Astro/svgo ship a fix; re-check each dependency update. Re-checked in Prompt 20 (2026-12-22): the latest `svgo` (4.1.0) still requires `css-what` ^7, so no fix is available |
| T21 | `light-dark()` unsupported in older browsers | Low | Low (mitigated) | **Mitigated in Prompt 05:** `@supports not (color: light-dark(...))` block supplies light-theme values for every token (sync enforced by test). Such browsers get light theme only. The browsers in the test matrix all support `light-dark()`, so the fallback itself is covered by the unit test only |
| T25 | Readiness automation can be satisfied by a trivial test file and a rubber-stamp review | Medium | High | ADR-032: human review against TOOLS.md §6 cards, generated per-tool E2E (Prompt 07+), Prompt 12/19 audits; reviewer name recorded in content |
| T26 | Production deploy without `PUBLIC_SITE_ENV=production` ships a fully noindex site (safe failure, but silent) | Medium | Medium | **Mitigated in Prompt 23:** `deploy.yml` sets the variable from the chosen target, runs `check:seo` in that mode before upload, and `check:live` fails if production sends noindex or a preview does not |
| T27 | `@astrojs/react` emits its client entry (≈68 KB gzip) into dist/ on every build even with no islands; never referenced or downloaded (E2E asserts no React script requests) | Certain | Low | Discovery uses plain TypeScript (ADR-035). The workspace fixture loads the React runtime via its external mount (ADR-036). |
| T28 | Physical iOS Safari was checked once by the founder (reported 2026-12-22, device not recorded). PRs run Chromium only; Firefox, Desktop Safari and iPhone 13 emulation run on `main`, daily and on demand | Medium | Low–Medium | Automated `cross-browser` CI job; manual iPhone check before launch (script in TESTING.md §9), owner: founder |
| T29 | A real Windows contrast theme is not yet checked by a person (screen readers: reported done by the founder, 2026-12-22) | Medium | Medium | Zoom, text spacing, forced colors (Chromium), focus and announcements are automated since Prompt 22 (TESTING.md §27). Manual script in TESTING.md §9, before launch, owner: founder |
| T30 | Tailwind v4 resolves sizing utilities with spacing names (`max-w-2xl` = 32 px) because spacing tokens are named xs…4xl | Medium | Medium | Unit test forbids `(max-|min-)?(w|h)/size-{xs…4xl}` in src; use explicit widths or container tokens |
| T31 | Inline SVG icon per card repeats path data (fixture /tools ≈25 KB gzip dev HTML for 40 cards) | Medium | Low | Measure production HTML when tools publish; switch to an SVG sprite (`<use>`) only if it becomes material |
| T32 | Mobile homepage lists all featured cards (Stitch mobile shows 6 + "Show more" disclosure) | Certain | Low | Design difference recorded; add disclosure if founder wants exact parity |
| T33 | Palette and directory filtering are client-side only; without JS the triggers fall back to /tools (full list) | Low | Low | Acceptable progressive enhancement |
| T34 | "compress json" returns 1 result vs 3 illustrative rows in the Stitch palette (AND semantics) | Certain | Low | Intentional; revisit with usability feedback, not by loosening ranking blindly |
| T35 | localStorage history is per-browser and unencrypted; it contains only tool IDs/timestamps, but a shared computer reveals which tools were used | Low | Low | Clear history/favorites controls on the homepage; documented in the privacy policy (Prompt 23) |
| T36 | Search on low-end mobile is slower than the desktop benchmark | Low | Low | Measured in Prompt 22 with 4× CPU throttling: p95 12.5 ms at 500 tools (TESTING.md §27). No action needed |
| T24 | Catalogue metadata (aliases, short descriptions, related tools, featured flags) was written from TOOLS.md and Stitch screens without keyword research | Medium | Low–Medium | Review in Prompt 19 / with ADR-028 research; all are one-file edits |
| T22 | Inline logo SVG repeated in header + footer | Low (measured) | Low | **Measured Prompt 07:** full page HTML 24 KB raw / 6.9 KB gzip including both logos; acceptable, no change |
| T23 | Self-hosted fonts load with `swap` without metric-matched fallbacks → possible CLS | Low (mitigated) | Low–Medium | **Mitigated in Prompt 12:** Latin WOFF2 fonts preloaded in `BaseLayout.astro` (≤2 fonts) with `Inter Fallback` / `JetBrains Mono Fallback` `size-adjust` metrics; Lighthouse CLS = `0` on `/`, `/tools`, `/json-tools`, `/json-minifier`, `/guides/json-minification` |
| T37 | Case Converter is slow on large text with accents or other non-ASCII letters: up to about 16 s for 10 MiB (`Intl.Segmenter`) | Low | Low | **Mitigated 2026-12-22:** plain English text now takes about 3 s for 10 MiB, down from 30 s (TESTING.md §32). Large inputs run in a worker and can be cancelled. Lower the 10 MiB limit if slow devices still reach the 30 s timeout |
| T38 | CSP and security headers are verified under local Wrangler only; HSTS is not served yet | Medium | Medium | `deploy.yml` runs `tests/e2e` against the deployed preview and `check:live` against both hosts. Headers and CSP passed on the preview host (2026-12-22). Open: the production host, and HSTS once HTTPS works (DEPLOYMENT.md §4) |
| T39 | `main` has no branch protection | Low | Medium | **Accepted by the founder 2026-12-22:** GitHub offers rulesets here only with Pro or a public repository, and neither is wanted for this alone. CI is the gate: agents merge only after it passes (AGENTS.md §6). Dependabot alerts are on, and `.github/dependabot.yml` proposes version updates |
| T40 | `/xml-tools` and `/yaml-tools` were indexable with one published tool each | Closed | n/a | **Resolved 2026-12-22:** the founder approved the 27 drafts, so XML now lists 5 tools and YAML 3. The smallest categories (SQL, CSS) list 2 |
| T41 | The Cloudflare token is a repository secret, so any workflow in the repository can read it, including one on a branch | Low | High | Token limited to Workers scripts in one account, with no DNS access; few people with write access; replace the token if exposure is suspected. Environment secrets need GitHub Pro (DEPLOYMENT.md §5) |
| T18 | `.node-version` (`24.24.0`) and `package.json` (`^22.23.4 \|\| ^24.16.0 \|\| >=26.3.0`) now match `eslint-plugin-astro`'s declared engine for CI; local developer machines still on `24.14.0` see a non-blocking pnpm engine warning | Low | Low | CI uses `.node-version` (`24.24.0`); developers can upgrade local Node to ≥24.24.0 |
| T19 | CodeDataTools is a nested Git repo inside the unrelated `Config Manager/` repository; the parent may show it as untracked | Medium | Low | Founder may add `CodeDataTools/` to the parent's ignore rules or move the folder; not changed by agents |
| T20 | TypeScript 7 (native) cannot be adopted until typescript-eslint and @astrojs/check support it | Certain | Low | Re-check when those packages widen peer ranges |

## Prompt 10–12 verification notes
- **W1 (measured Prompt 12):** In `dist/`, `MinifierWorkspace` is 121.4 KiB gzip, React client is 65.8 KiB gzip, and worker bundle is 2.1 KiB gzip. Discovery routes load ~5–6 KiB JS (0 React/CodeMirror). Lighthouse Perf = 100 / CLS = 0 across tested routes.
- **W2 (mitigated Prompt 12):** Undo history turns off >1,000,000 chars; isolated 20 MiB upload → process → Reset drops main-thread `JSHeapUsedSize` from 24.95 MiB → 4.78 MiB after GC, though browser/V8 reclamation timing varies under repeated multi-file runs.
- **W3 (mitigated):** External-script mounting (ADR-036) + shadow-root CodeMirror styles pass strict CSP (`0` violations).
- **W4 (partially resolved):** Automated 5-project suite (Chromium, Pixel 7, Firefox, Desktop WebKit, iPhone 13 emulation) passes; the founder reported the iPhone and screen reader checks done on 2026-12-22 (T28, T29). A real Windows contrast theme remains open (TESTING.md §9).

## Assumptions (documented, non-blocking)
| ID | Assumption |
|---|---|
| A1 | Stitch screenshots exist in the Stitch UI and can be exported manually (MCP returned none). |
| A2 | The 40-tool catalogue and category set are provisional and may change after research. |
| A3 | English-only launch; global audience; USD for `offers.priceCurrency`. |
| A4 | No user accounts or premium features before R3; premium would require a new architecture ADR. |
| A5 | Supported browsers: last 2 major versions of evergreen browsers (TESTING.md §4.8). |
| A6 | Free Cloudflare/GitHub tiers suffice initially (verify limits at T1.9a). |
| A7 | Debounce 300 ms and other UX constants are starting points, tuned with testing. |

## Design questions (D-series)
| ID | Question | Default until answered |
|---|---|---|
| D1 | Input boundary contrast fix | Darker input border token |
| D2 | Tablet layouts (no mockups) | DESIGN.md §4 defaults |
| D3 | Homepage H1 "Free Online Developer Tools" conflicts with spec's "no Free messaging" | Keep approved H1 |
| D4 | Minifier options toggles | Resolved by founder in Prompt 11: manual first use, optional auto-process, lossless output only |
| D5 | Shadow values (spec vs HTML) | Spec values |
| D6 | Logo mint `#05FCC0` vs token `#10B981` | Keep both as specified |
| D7 | Palette "Recent searches" persists typed queries (privacy) | Show recent tools instead |
| D8 | "Share" button semantics | Share page URL only |
| D9 | Stitch homepage JSON-LD includes `SearchAction` without a search URL | Omit SearchAction |
| D10 | Mobile actions pinned above keyboard (spec) vs inline (mockup) | Sticky bottom bar when editor focused |
| D11 | Processing/stale/toast/404/guide/legal page designs missing | DESIGN.md [P] defaults, reviewed in T1.4a |
| D12 | Dark `primary-hover` not specified | `#93C5FD` pending approval |
| D13 | Defer JSON Repair, HTML Minifier, JSON to TypeScript (TOOLS.md deferral table) | HTML Minifier deferred (`ADR-042`, accepted 2026-12-22); JSON Repair and JSON to TypeScript built |
| D14 | Earlier production launch with ~13 tools vs launch at Prompt 23 | Launch at Prompt 23 (founder roadmap) |
| D15 | Standalone wordmark/lockup SVG (e.g. for OG image): original letter counters are white-filled paths, so dark/transparent variants need letter+counter paths combined with `fill-rule="evenodd"` (geometry-preserving but a structural change) or a designer-supplied file | No lockup SVG; header/footer use symbol + live text (matches Stitch). The sharing image (DESIGN.md §3.8) also uses the symbol + live text, so it did not need the lockup |
| D16 | Original logo contains a C2PA content-credentials block | **Resolved (Prompt 05):** original preserved with its manifest; derivatives don't copy it and are documented in `design/brand-assets/DERIVATIVES.md` |

## Open questions (Q-series)
| ID | Question | Impact |
|---|---|---|
| Q1 | Keyword & competitor research: which tools/intents first, combined vs separate pages | Wave order, ADR-016, content priorities |
| Q2 | Is a premium tier planned within 12 months? | Would require accounts/backend ADR; affects nothing in Phase 1 |
| Q3 | Current AdSense consent/CMP and placement policy requirements; iframe isolation compatibility. **Researched 2026-12-22** (ADS_RESEARCH.md): a certified CMP is needed for personalised ads in the EEA, UK and Switzerland. Open: whether Google accepts an ad page that frames its own editor (matters only for ADR-012 option c), and the legal questions on limited ads and the DPDP Rules (Q5) | ADR-012 |
| Q4 | AI crawler policy in robots.txt | Default allow |
| Q5 | Legal review of privacy policy/terms. Operator: an individual in India (founder, 2026-12-22). The pages are written and published in the repository without a legal review; the open questions are in `docs/legal/README.md`. The founder approved merging the second revision on 2026-12-22 (PR 25) | Founder decides whether to launch without the review |
| Q6 | Security contact **resolved 2026-12-22:** `security@codedatatools.com`, published in security.txt. General contact, bugs and requests: `support@codedatatools.com` (founder, 2026-12-22). The founder confirmed that both mailboxes receive mail, and later that day the plan to set up Cloudflare Email Routing for them, so test both again before launch | Footer pages |
| Q7 | Analytics need at launch (default: none) | ADR-011 |

Prompt 14 XML & SQL implementation (2026-12-18): Implemented all 4 XML tools (`xml-formatter`, `xml-minifier`, `xml-validator`, `xml-to-json`) and 2 SQL tools (`sql-formatter`, `sql-minifier`) with zero new dependencies (`ADR-040`), keeping all 6 tools and their documentation as `draft` pending founder review (`18` implemented, `12` published, `28` drafts, `22` remaining unimplemented). Hosted PR CI verification and founder publication approval remain before Prompt 15.

Prompt 15 Encoding & Decoding implementation (2026-12-18): Implemented all 5 encoding tools (`base64-encoder`, `base64-decoder`, `url-encoder`, `url-decoder`, `jwt-decoder`) with zero new dependencies, keeping all 5 tools and docs as `draft` behind dev review mode (`40` registered, `23` implemented, `12` published, `28` drafts, `17` remaining unimplemented). Separate paired pages with header `"Switch to Encoder/Decoder"` links follow `ADR-016` pending Semrush/GKP keyword pairing evidence (`ADR-028`).
