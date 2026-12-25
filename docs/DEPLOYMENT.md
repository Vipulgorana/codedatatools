# Deployment and Infrastructure

Authoritative for: hosting, environments, CI/CD, headers, caching, DNS, rollback and monitoring. Hosting decision: ADR-002.

## 1. Cost posture
Target: $0 infrastructure beyond the domain registration. Cloudflare Workers static asset requests on the free plan, GitHub and GitHub Actions (standard runners are free for a public repository) are expected to suffice initially. **Verify current Cloudflare free-plan limits and GitHub Actions minute allowances at T1.9a** — do not rely on this statement for budgeting.

## 2. Environments
| Env | Trigger | URL | Indexing |
|---|---|---|---|
| Local | `pnpm dev` / `pnpm preview` / `wrangler dev` | localhost | n/a |
| Preview | Started by hand (`deploy.yml`, target `preview`) | `codedatatools-preview` Worker on `workers.dev` | **Not indexable**: every page `noindex` + `X-Robots-Tag: noindex, nofollow` (added by the build integration); robots.txt does not block, so the directives stay visible (ADR-032) |
| Production | Started by hand from `main` (`deploy.yml`, target `production`), founder only | https://codedatatools.com | Allowed |

Merging to `main` deploys nothing. The preview URL is public to anyone who has the link. The preview is its own Worker, so it can be deployed before production exists and can never replace it (ADR-048). Production has `workers_dev` and `preview_urls` off, so it is reachable only through the custom domain. Static asset requests are [free and unlimited](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) (checked 2026-12-22), and nothing here needs a paid plan.

Build-time env var `PUBLIC_SITE_ENV=production|preview` controls the robots tag, the sitemap, robots.txt and the noindex header. No runtime secrets exist (static site). `.dev.vars`/`.env*` are git-ignored.

## 3. Domain, DNS, HTTPS
- Registrar: any; DNS on Cloudflare (zone `codedatatools.com`).
- Attach the Worker via **Custom Domain** for apex `codedatatools.com`; redirect `www` → apex with a Cloudflare redirect rule (301, preserve path, drop nothing).
- HTTPS: Cloudflare-managed certificate; "Always Use HTTPS" on; HSTS via header (SECURITY.md §7) after verification.
- DNS TXT for Search Console domain verification.
- Email: `security@codedatatools.com` is published in security.txt and `support@codedatatools.com` in the legal page drafts, and the founder confirmed on 2026-12-22 that both receive mail (RISKS.md Q6). Keep their MX records when changing DNS; publish SPF and DMARC records that match the mail provider in use, to prevent spoofing. `v=spf1 -all` is right only if no mail is ever sent from the domain, and replies from `support@` would break it.

## 4. Wrangler configuration
- `wrangler.jsonc`: the production Worker `codedatatools`. The custom domain is connected in the Cloudflare dashboard, not in this file. A deploy with no routes in the file leaves the dashboard's domain alone (read in the source of Wrangler 4.176.0; confirm on the second production deploy).
- `wrangler.preview.jsonc`: the preview Worker `codedatatools-preview`.
- Both serve `./dist` with `not_found_handling: "404-page"`. `html_handling` is omitted, so the documented default `auto-trailing-slash` applies (ADR-015).
- No `main` (assets-only Worker); Astro Cloudflare adapter not used (static output).
- `public/_headers` and `public/_redirects` are copied to `dist/`; `.assetsignore` excludes non-public build artefacts.

### `_headers`
`public/_headers` is the source: the security headers from SECURITY.md §7 on every path, `immutable` caching for `/_astro/*`, one week for `/fonts/*` and `/brand/*` (their names are not hashed), and revalidation for `search-index.json`. Preview builds add `X-Robots-Tag: noindex, nofollow` to `/*`.

**HSTS** (`max-age=31536000; includeSubDomains`) is in the `/*` block since 2026-12-24, after HTTPS worked on the apex and on `www`. Browsers remember it for a year, so every new subdomain must serve HTTPS from its first day.

HTML, `sitemap.xml` and `robots.txt` use Cloudflare's default, which is `public, max-age=0, must-revalidate`. On the preview, a new deploy and a rollback both showed immediately (2026-12-22).

## 5. CI/CD (GitHub Actions)
`ci.yml` (PR + main) runs the TESTING.md §7 gates. `deploy.yml` deploys, and only when someone starts it (Actions → Deploy → Run workflow).

What `deploy.yml` does, in order:
1. Stops if the secrets are missing. For production it also stops unless it runs from `main` and `codedatatools.com` was typed to confirm.
2. Stops unless `ci.yml` passed for the same commit. For production, a pull request run does not count, because it skips the cross-browser and Lighthouse jobs.
3. Builds in the matching mode, then runs `check:seo` and `check:build`.
4. Production only: stops unless `/privacy`, `/terms`, `/about` and `/contact` are in the build.
5. Runs `wrangler deploy` and writes the version ID to the run summary.
6. Runs `pnpm check:live`: status codes, security headers, indexing, robots.txt, sitemap, security.txt and redirects. On preview it then runs the whole `tests/e2e` suite against the deployed URL, including the CSP and accessibility tests.

To roll back instead of deploying, fill in `rollback_version` (§7).

A failed live check does not undo the deploy. Roll back (§7) if visitors are affected.

**Why not a required reviewer?** The workflow was built when the repository was private. It is public since 2026-12-23, and GitHub offers required reviewers and environment secrets to public repositories on the free plan ([GitHub docs](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments), checked 2026-12-23). Neither is set up. Turning them on is a settings change for the founder (RISKS.md T39, T41). Until then the manual start is the approval. It guards against accidents, not against someone with write access: any workflow in the repository can read repository secrets, so keep write access limited (RISKS.md T41).

### One-time setup (founder)
1. Create or open the Cloudflare account and turn on two-factor sign-in. Open **Workers & Pages** once and choose the account's `workers.dev` subdomain.
2. Create an API token limited to this one account with **Workers Scripts: Edit** and, if Wrangler asks for it, **Account Settings: Read**. No zone or DNS permission is needed, because the domain is connected by hand.
3. In GitHub: Settings → Secrets and variables → Actions → New repository secret. Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Never put them in a file, issue or chat.

### Production build on the preview address
To see the site exactly as it will launch, with the full sitemap and production robots.txt, run the workflow with target `preview` and **production_build** ticked. After the build checks, the workflow adds `X-Robots-Tag: noindex, nofollow` to every path, and the live check fails if any page is missing it. Canonical and sitemap links point to `https://codedatatools.com`, so they open only once the domain is connected. Run the workflow again without the tick to go back to the normal preview.

### First preview
Run the workflow with target `preview`. Then test the rollback once (§7).

### First production deploy
1. Finish the parts of §10 that do not need the live site.
2. Run the workflow from `main` with target `production`, the confirmation text, and **the domain is not connected yet** ticked. The Worker now exists but has no public address.
3. In Cloudflare: open the Worker → **Domains** tab → **Add Domain** and add `codedatatools.com` (older dashboards: Settings → Domains & Routes). Turn on Always Use HTTPS and add the `www` redirect (§3).
4. Run the workflow again without the tick, so that the live check runs.
5. Add HSTS (§4) in its own pull request and deploy again.

Steps 2 and 3 were done on 2026-12-24. The domain is registered at Hostinger and its DNS is on Cloudflare (Free plan). The `www` record is a proxied `A` record to the placeholder `192.0.2.1`, which only the redirect rule uses. Cloudflare's Bot Preference Sync must stay off, because it changes `robots.txt` and the live check then fails. Cloudflare Web Analytics must stay disabled for the zone. Cloudflare turned it on by itself and added its script to every page in a browser; the CSP blocks it, but it logs an error, and ADR-011 allows no analytics. `check:live` does not see that script, because Cloudflare adds it only for browsers, so open a page and look at the console after a zone change.

## 6. Asset versioning & caching
Astro emits hashed filenames under `/_astro/` → immutable caching. Fonts copied with hashed names or versioned paths. HTML never cached long. `public/sw.js` keeps opened pages for offline use and takes HTML from the network first, so a deploy or rollback shows at once (ADR-104). To switch it off for everyone, replace the file with one that calls `self.registration.unregister()` and deletes the `cdt-` caches; deleting the file is not enough.

## 7. Rollback
Every deploy creates a Worker version, and a rollback puts an earlier version back in place, assets included. The first deploy has nothing to roll back to.

**GitHub:** Actions → Deploy → Run workflow. Choose the target and paste the version ID to return to (each Deploy run lists its own in the summary). Production also needs the confirmation text. This skips the build and the CI check.

**Dashboard:** Workers & Pages → the Worker → Deployments → the three dots beside the last good version → Rollback.

**Command line,** signed in with `wrangler login` or with the two values from §5 set in the shell:
```text
pnpm exec wrangler deployments list --config wrangler.jsonc
pnpm exec wrangler rollback <version-id> --config wrangler.jsonc --message "why"
```
Use `--config wrangler.preview.jsonc` for the preview Worker. The version ID is also in the summary of each Deploy run, with its commit.

Afterwards:
1. Check that the pages load. To run `pnpm check:live https://codedatatools.com production`, first check out and build the commit you rolled back to, because the check compares the site with `dist/`.
2. Revert the bad commit on `main` through a pull request. Otherwise the next deploy brings the problem back.

Limits: only the 100 most recent versions can be restored, and versions older than 30 days may be deleted ([Cloudflare docs](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/), checked 2026-12-22). For anything older, revert in Git and deploy. A rollback does not change the domain, DNS or redirect rules, and it does not undo HSTS in browsers that already received it.

**Rollback test on preview:** deploy twice from different commits, roll back to the first version, confirm that the first commit's content is served, then deploy again. Done on 2026-12-22 with the workflow: the site served the first build again within seconds (checked by the build time in `security.txt`), and the newer version was then put back the same way.

## 8. Monitoring
- Uptime: free external HTTP check on `/` and `/json-minifier` (provider TBD; must not send page content anywhere — it only fetches public URLs).
- Cloudflare dashboard request/error metrics (no page script).
- Search Console coverage/CWV weekly review; Bing Webmaster.
- Client error reporting: **none at launch**. If added later, must strip all user content (SECURITY.md §2) and be reviewed.
- Dependency alerts: Dependabot/Renovate.

## 9. Search Console & analytics setup
Search Console (DNS TXT) at first production deploy; submit sitemap. Analytics: ADR-066. The measurement ID is in `src/analytics/config.ts`; the settings that the Google account needs are listed in the ADR. After the first release with analytics, open the site, allow analytics and check that the visit appears under Reports → Realtime.

## 10. Launch checklist (production)
- [x] All CI gates green on `main` (`4eb6f5b`, 2026-12-24).
- [ ] Manual device and screen reader checks done (TESTING.md §9): iPhone and screen reader reported done, Windows contrast theme open.
- [ ] Preview manually reviewed against Stitch screens.
- [x] 404 returns 404; `www` and `http` redirect correctly; trailing-slash behaviour matches ADR-015 (`check:live`, 2026-12-24).
- [ ] Headers and CSP verified on production (no violations in console), HSTS added.
- [x] robots.txt allows crawl; sitemap lists only published pages (2026-12-24).
- [x] Privacy policy, terms, about, contact published (`src/content/pages/`, open legal questions: `docs/legal/README.md`).
- [ ] `security@codedatatools.com` and `support@codedatatools.com` each receive a test message from an outside address, and `/.well-known/security.txt` returns 200.
- [ ] Rich Results Test run on one tool page, one guide and one category page.
- [ ] Search Console verified, sitemap submitted.
- [x] Rollback tested once on preview (2026-12-22, §7).
