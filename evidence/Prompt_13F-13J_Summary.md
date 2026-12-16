# Prompt 13F–13J | 16 December 2026

Condensed from the founder-supplied agent report. This is secondary evidence. The code, raw traces, screenshots and sign-off messages are outside this archive.

## Reported changes

- 13F added eligible draft discovery and interaction checks. Test-only yaml 2.9.1 and sax 1.6.1 added. No runtime dependencies added. CSV path collisions disambiguated, Diff exponents use BigInt and summary counts respect the cap. Repair reports totals and truncation and offers an undoable apply action. TypeScript shape naming improved from 9,565 to 478 ms in the reported 1 MiB test.
- 13G addressed Viewer focus, mobile warnings, Validator statistics and limit messages. 48 screenshots reported under playwright-report/review-13g/. Manual NVDA, VoiceOver and physical device checks remain.
- 13H updated metadata and length tests. 13I marked the eleven remaining JSON tools approved and published. All twelve and two guides carry reported Founder review dates of 2026-12-16. XML and YAML category counts overlap JSON membership.
- 13J reported README, check_list.txt, TASKS, TESTING and RISKS updated. No evidence of remote launch.

## Local verification as reported

Frozen install, type checks, lint, registry 5/5, 1,287 unit tests in 31 files. Both build modes 21 pages and 76 inspected files. Preview noindex restored. The production route list gives 3 top-level pages + 2 guides + 3 categories + 12 tools = 20. Check 404 separately. Seven related-link warnings, two deprecation hints and three moderate build-time advisories remain.

E2E passed/skipped where supplied. Preview 60 passed, discovery fixtures 54 passed, workspace 51/15, Minifier 6/4, Formatter 6/4, JSON tools 40/10. Optional Chromium audit 2/2 reported separately. Verify skips before comparing totals.

## Lab measurements

Lighthouse mobile on local production-mode Wrangler reported all four scores 100 on all JSON tools, CLS 0, LCP 1083–1133 ms, TBT 2–24 ms. Directory performance 99. No field data. Gzip bytes reported for CSS 8274, React 67413, shared parts 115956, workspace 6863, islands 1248–5831, workers 1021–5615. Search p95 for 40/217/500 synthetic tools 0.068/1.166/3.359 ms.

Chromium 4× CPU throttling. Approximate 2 MiB processing times in ms unless marked. Input shape and timing boundaries require confirmation.

| Tool | ms |
|---|---:|
| Minifier | 887 |
| Formatter | 452 |
| Validator | 395 |
| Escape | 577 |
| Unescape | 444 |
| CSV | 605 |
| YAML | 500 |
| XML | 736 |
| Repair | 553 |
| TypeScript (1 MiB) | 478 |
| Diff (184 KiB) | 672 |
| Viewer including tree | 2940 |

Do not infer UI blocking from elapsed time. A single size per tool cannot demonstrate near-limit stability.
