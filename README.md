# CodeDataTools

> Less interface. More utility.

CodeDataTools (`https://codedatatools.com`) is a static-first platform of free, browser-based developer utilities for code, text and data. The goal is to compete on correctness, speed, accessibility, privacy and genuinely useful technical documentation — not on catalogue size or promotional copy.

**JSON Category Published (Prompts 11–13J) — Prompt 14.0 Corrective Checkpoint Complete Locally (awaiting hosted CI pass before Prompt 14 XML/SQL).** All `12` JSON tools (`json-minifier`, `json-formatter`, `json-validator`, `json-escape`, `json-unescape`, `json-to-csv`, `json-to-yaml`, `json-to-xml`, `json-viewer`, `json-diff`, `json-to-typescript`, `json-repair`) and `2` supporting technical guides are approved and published (`20` indexable routes in `sitemap.xml` across `/`, `/tools`, `/json-tools`, `/xml-tools`, `/yaml-tools`, `/guides`, guides, and JSON tools, plus `404.html` `noindex` = `21` built `.html` files), while the remaining `28` non-JSON tools stay `draft` and excluded from production builds and search indexes. Legal pages (`/about`, `/privacy`, `/terms`, `/contact`) are not yet built (deferred to Prompt 23 / `Q5`). In `pnpm dev`, complete draft implementations (when present) appear automatically with dev-only `Draft` badges via `src/layout/dev-discovery.ts`.

## Documentation map

Each topic has exactly one authoritative document. Other documents link to it rather than restating it.

| Document | Authoritative for |
|---|---|
| [AGENTS.md](AGENTS.md) | Rules for AI coding agents and human contributors |
| [CLAUDE.md](CLAUDE.md) | Claude Code entry point (points to AGENTS.md) |
| [docs/PRD.md](docs/PRD.md) | Product scope, users, goals, release scope, acceptance targets |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design, repository structure, registry, workspace, workers |
| [docs/DESIGN.md](docs/DESIGN.md) | Design tokens and UI specs retrieved from Google Stitch |
| [docs/TOOLS.md](docs/TOOLS.md) | Tool catalogue, templates, JSON Minifier reference spec |
| [docs/SEO.md](docs/SEO.md) | URLs, metadata, structured data, sitemap, indexation |
| [docs/AEO.md](docs/AEO.md) | Per-tool documentation content standard |
| [docs/SECURITY.md](docs/SECURITY.md) | Threat model, privacy, CSP, third-party script policy |
| [docs/TESTING.md](docs/TESTING.md) | Test strategy, quality gates, performance budgets |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Cloudflare hosting, CI/CD, headers, caching, rollback |
| [docs/TASKS.md](docs/TASKS.md) | Dependency-ordered implementation checklist |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Architecture decision records (ADRs) |
| [docs/RISKS.md](docs/RISKS.md) | Risks, assumptions, open questions |

## Implemented stack

Astro static output, strict TypeScript, Tailwind CSS v4, React 19, CodeMirror 6 and per-engine Web Workers. Vitest and Playwright with axe exercise the implementation. Wrangler serves the build locally using Cloudflare Workers Static Assets.

Roadmap tracker: [docs/check_list.txt](docs/check_list.txt) (founder's prompt sequence 00–26). Task mapping: [docs/TASKS.md](docs/TASKS.md). Latest audit: [docs/ARCHITECTURE_AUDIT.md](docs/ARCHITECTURE_AUDIT.md).

Full rationale and the changes from the originally proposed stack: [docs/DECISIONS.md](docs/DECISIONS.md).

## Design source

Google Stitch project **CodeDataTools**, ID `5490626456366120637` (12 approved screens). See [docs/DESIGN.md](docs/DESIGN.md).

## Getting started

**Requirements:** Node.js `^22.23.4 || ^24.16.0 || >=26.3.0` (`package.json` `engines`, matching `astro` + `eslint-plugin-astro`). Pinned in `.node-version` to verified Node 24 LTS `24.24.0`. pnpm `12.29.0` via Corepack (pinned by `packageManager` in `package.json`).

```bash
corepack enable            # once per machine (may need an elevated shell on Windows)
pnpm install --frozen-lockfile
pnpm dev                   # http://localhost:4321
```
Without `corepack enable`, prefix commands with `corepack`, e.g. `corepack pnpm install`.

| Command | Purpose |
|---|---|
| `pnpm dev` | Astro dev server |
| `pnpm build` / `pnpm preview` | Static production build to `dist/` / preview it |
| `pnpm check` | `astro check` — type-checks `.astro` and `.ts` (strictest) |
| `pnpm check:build` | Built-output gate (run after `build`): no dev pages, inline code, external resources or draft-tool leakage |
| `pnpm check:seo` | SEO validation of the built site (`PUBLIC_SITE_ENV=production` to check a production build) |
| `pnpm test:e2e` | Build + Playwright/axe end-to-end tests against Wrangler (first run: `pnpm exec playwright install chromium`) |
| `pnpm test:e2e:fixtures` | Discovery-page layout tests with the dev-only full catalogue fixture |
| `pnpm test:e2e:workspace` | Build `dist-fixtures/` and exercise the workspace under the production CSP with Wrangler |
| `pnpm lhci` | Lighthouse gate on a production build (`PUBLIC_SITE_ENV=production pnpm build` first) |
| `pnpm bench:search` | Search performance measurements (synthetic 40/217/500 tools) |
| `pnpm check:registry` | Validate the tool/category registry against the filesystem |
| `pnpm brand:build` | Regenerate logo variants from `design/brand-assets/logo-original.svg` (add `--png <sharp entry>` for the apple-touch icon) |
| `pnpm lint` / `pnpm format` | ESLint + Prettier check / write |
| `pnpm test` | Vitest unit tests |
| `pnpm cf:dev` / `pnpm cf:dry-run` | Serve `dist/` with Wrangler locally / validate deploy config (no deploy) |
| `pnpm check:live <url> <preview\|production>` | Compare a deployed host with `dist/` (DEPLOYMENT.md §5) |

Tool metadata lives in `src/registry/tools/`. See [the publication process](docs/TOOLS.md#4-adding-a-tool-process). The original logo is in `design/brand-assets/` and the approved screen exports are in `design/mockups/`. The component showcase is available at `/dev/showcase` on the dev server.

Environment variables: see `.env.example`. **Builds are preview (noindex everywhere) unless `PUBLIC_SITE_ENV=production`.** There are no runtime secrets; deployment credentials live only in GitHub repository secrets (DEPLOYMENT.md §5). Set `ASTRO_TELEMETRY_DISABLED=1` to opt out of Astro telemetry locally (CI does).

Production-equivalent Lighthouse `13.8.0` baselines run cleanly in 13J across all `12` published JSON tools (`100` Performance / `100` Accessibility / `100` Best Practices / `100` SEO, `CLS 0.0000`) and discovery/guide pages (`99–100` Performance / `100` A11y/BP/SEO). Since Prompt 22, `pnpm lhci` gates five representative pages in CI (`docs/TESTING.md §6`).

Licence: proprietary, all rights reserved (`"license": "UNLICENSED"`). Private repository (`origin/main` configured).
