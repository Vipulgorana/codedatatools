# Deployment and Infrastructure

Authoritative for: hosting, environments, CI/CD, headers, caching, DNS, rollback and monitoring. Hosting decision: ADR-002.

## 1. Cost posture
Target: $0 infrastructure beyond the domain registration. Cloudflare Workers static asset requests on the free plan, GitHub (public or private repo) and GitHub Actions free minutes are expected to suffice initially. **Verify current Cloudflare free-plan limits and GitHub Actions minute allowances at T1.9a** — do not rely on this statement for budgeting.

## 2. Environments
| Env | Trigger | URL | Indexing |
|---|---|---|---|
| Local | `pnpm dev` / `pnpm preview` / `wrangler dev` | localhost | n/a |
| Preview | Pull request | Worker preview URL (versioned preview or separate `codedatatools-preview` Worker) | **Not indexable**: every page `noindex` + `X-Robots-Tag: noindex, nofollow` (added by the build integration); robots.txt does not block, so the directives stay visible (ADR-032) |
| Production | Merge to `main` (with manual approval environment) | https://codedatatools.com | Allowed |

Preview URLs require the Worker's `workers.dev`/preview URL setting to be enabled; production traffic uses only the custom domain. No paid-plan feature is required by anything in this document (verify at Prompt 23 against current plan docs; static asset requests are not billed as Worker invocations per Cloudflare's static-assets docs at time of writing).

Build-time env var `PUBLIC_SITE_ENV=production|preview` controls robots, noindex header injection and canonical host. No runtime secrets exist (static site). `.dev.vars`/`.env*` are git-ignored.

## 3. Domain, DNS, HTTPS
- Registrar: any; DNS on Cloudflare (zone `codedatatools.com`).
- Attach the Worker via **Custom Domain** for apex `codedatatools.com`; redirect `www` → apex with a Cloudflare redirect rule (301, preserve path, drop nothing).
- HTTPS: Cloudflare-managed certificate; "Always Use HTTPS" on; HSTS via header (SECURITY.md §7) after verification.
- DNS TXT for Search Console domain verification.
- Email: `security@codedatatools.com` is published in security.txt, so it needs a provider or forwarding (MX records) before launch (RISKS.md Q6); add SPF/DMARC even if no mail is sent (`v=spf1 -all`, `p=reject`) to prevent spoofing.

## 4. Wrangler configuration (illustrative)
```jsonc
// wrangler.jsonc
{
  "name": "codedatatools",
  "compatibility_date": "<set at T1.9a>",
  "assets": {
    "directory": "./dist",
    "not_found_handling": "404-page"
    // "html_handling" omitted → documented default "auto-trailing-slash" (ADR-015)
  }
}
```
- No `main` (assets-only Worker); Astro Cloudflare adapter not used (static output).
- `public/_headers` and `public/_redirects` are copied to `dist/`; `.assetsignore` excludes non-public build artefacts.

### `_headers` (production, launch)
```text
/*
  Content-Security-Policy: <SECURITY.md §7>
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Cross-Origin-Opener-Policy: same-origin

/_astro/*
  Cache-Control: public, max-age=31536000, immutable

/fonts/*
  Cache-Control: public, max-age=31536000, immutable
```
HTML, `sitemap.xml`, `robots.txt`, `search-index.json`: default revalidating cache (no long `max-age`) so deploys take effect immediately; confirm Workers static-asset default caching behaviour at T1.9a and set explicit `Cache-Control: public, max-age=0, must-revalidate` if needed.
Preview build adds `X-Robots-Tag: noindex, nofollow` to `/*`.

## 5. CI/CD (GitHub Actions)
`ci.yml` (PR + main): checkout (SHA-pinned actions) → pnpm install `--frozen-lockfile` → TESTING.md §7 gates → upload `dist/` artefact.
`deploy.yml`:
- PR: build with `PUBLIC_SITE_ENV=preview` → `wrangler versions upload` / preview deploy → comment preview URL.
- `main`: build production → environment `production` (required reviewer) → `wrangler deploy` → post-deploy smoke test (`/`, `/json-minifier`, `/sitemap.xml`, a 404 path expects 404, headers present).
Secrets: `CLOUDFLARE_API_TOKEN` (scoped: Workers Scripts edit, single account), `CLOUDFLARE_ACCOUNT_ID` in the `production`/`preview` environments only.

Alternative: Cloudflare Workers Builds (Git integration) — simpler but splits quality gates from deploy; we keep GitHub Actions so deploy only happens after all gates pass.

## 6. Asset versioning & caching
Astro emits hashed filenames under `/_astro/` → immutable caching. Fonts copied with hashed names or versioned paths. HTML never cached long. No service worker.

## 7. Rollback
- Every deploy creates a Worker version; rollback via `wrangler rollback` (or dashboard) to the previous version — document exact command at T1.9a after verifying current Wrangler CLI behaviour.
- Git: revert commit → normal pipeline.
- Keep the last known-good `dist/` artefact (Actions retention ≥ 30 days).

## 8. Monitoring
- Uptime: free external HTTP check on `/` and `/json-minifier` (provider TBD; must not send page content anywhere — it only fetches public URLs).
- Cloudflare dashboard request/error metrics (no page script).
- Search Console coverage/CWV weekly review; Bing Webmaster.
- Client error reporting: **none at launch**. If added later, must strip all user content (SECURITY.md §2) and be reviewed.
- Dependency alerts: Dependabot/Renovate.

## 9. Search Console & analytics setup
Search Console (DNS TXT) at first production deploy; submit sitemap. Analytics per ADR-011 (none at launch).

## 10. Launch checklist (production)
- [ ] All CI gates green on `main`.
- [ ] Preview manually reviewed against Stitch screens.
- [ ] 404 returns 404; `www` and `http` redirect correctly; trailing-slash behaviour matches ADR-015.
- [ ] Headers and CSP verified on production (no violations in console).
- [ ] robots.txt allows crawl; sitemap lists only published pages.
- [ ] Privacy policy, terms, about, contact published.
- [ ] `security@codedatatools.com` receives a test message from an outside address, and `/.well-known/security.txt` returns 200.
- [ ] Search Console verified, sitemap submitted.
- [ ] Rollback tested once on preview.
