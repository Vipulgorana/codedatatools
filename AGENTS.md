# AGENTS.md — Rules for coding agents and contributors

These rules apply to Claude Code, Codex and any other automated or human contributor. They are mandatory. When a rule conflicts with a request, stop and report the conflict instead of silently picking one.

## 1. Before changing anything

1. Read `README.md`, this file and the authoritative doc for the area you are touching (map in `README.md`).
2. Read `docs/TASKS.md` and identify the task ID you are working on. Do not start tasks whose dependencies are not complete.
3. Read `docs/DECISIONS.md`. Do not reverse an accepted decision without proposing a new ADR.
4. Inspect existing code for a component, utility or pattern that already does what you need. Reuse it.

## 1a. Documentation precedence and conflicts

When sources disagree, precedence is:

1. An explicit instruction from the founder in the current task.
2. Accepted ADRs in `docs/DECISIONS.md` (a later ADR supersedes an earlier one it names).
3. The authoritative document for the topic (map in `README.md`).
4. Other documents in `docs/`.
5. Stitch HTML (visual reference only; never overrides 1–4 on semantics, accessibility, security or SEO).

Rules: (a) never resolve a conflict silently — state it in your report; (b) if the conflict involves product scope, branding, business model, approved design, stack, hosting, paid services or privacy positioning, stop and ask; (c) otherwise follow the higher-precedence source and fix the lower one in the same change, citing both.

`docs/TASKS.md` maps the founder's prompt numbers to tasks and holds the current status. `docs/check_list.txt` is a historical list and no longer maintained (founder, 2026-12-22). Work outside the task you were given is out of scope (R1).

## 2. Hard rules

| # | Rule |
|---|---|
| R1 | **Phase boundaries.** Only implement work belonging to the current phase in `docs/TASKS.md`. |
| R2 | **Scope.** Do not modify unrelated files, reformat unrelated code or "tidy up" while doing another task. |
| R3 | **Dependencies.** No new runtime or dev dependency without: (a) a stated need, (b) a check that existing code/platform APIs cannot do it, (c) size/maintenance/licence notes, (d) an entry in `docs/DECISIONS.md` if it is a runtime dependency. Pin exact versions in the lockfile. |
| R4 | **TypeScript strict.** `strict: true` and `noUncheckedIndexedAccess: true` stay on. No `any` without an inline justification comment. No `@ts-ignore`; `@ts-expect-error` only with a reason. |
| R5 | **Single source of truth.** Tool names, slugs, categories, counts, descriptions, SEO titles and related links come from the registry (`src/registry/`). Never hardcode them in pages or components. |
| R6 | **No fabricated data.** No invented tool counts, usage numbers, ratings, reviews, benchmarks, processing times, byte counts or citations. Example byte counts must be computed by a test. |
| R7 | **Engines are pure.** Processing logic lives in `src/engines/<tool-id>/`, has no DOM/framework imports and ships with unit tests. New engine = new tests in the same change. |
| R8 | **Privacy.** User input/output must never be placed in URLs, analytics events, error reports, logs or storage. Only tool IDs and preferences may be persisted (see `docs/SECURITY.md`). |
| R9 | **No unsafe HTML.** No `innerHTML`, `set:html`, `dangerouslySetInnerHTML` or `eval`/`new Function` with user-derived data. Exceptions require a SECURITY.md entry. |
| R10 | **SEO & accessibility.** Every page change must keep `pnpm check:seo` and the axe suite passing. Do not remove headings, labels, alt text or keyboard support to make something "work". |
| R11 | **Design fidelity.** UI must match `docs/DESIGN.md` and the referenced Stitch screens. Do not redesign. If the design is ambiguous, implement the documented default and record it. |
| R12 | **Secrets.** Never commit `.env*`, API keys, tokens, Cloudflare credentials or `.dev.vars`. Never print secrets in logs or PR text. |
| R13 | **Docs follow behaviour.** If you change behaviour, update the authoritative doc and the tool's user-facing documentation in the same change. |
| R14 | **Honesty.** Never claim something works without running the checks. Never hide, skip, weaken or delete a failing test to get green. Report it. |
| R15 | **Meaningful tests.** Tests assert real behaviour against independent fixtures or specifications. A test that only re-asserts a mock's return value, or snapshots generated markup without checking behaviour, does not count toward the Definition of Done. |
| R16 | **Decisions.** Any choice that affects more than the current tool (new dependency, new template, new pattern, changed contract) gets an ADR entry (Proposed) in the same change. |
| R17 | **Throughout, not later.** Tests, accessibility, security and documentation for a feature are part of that feature's task. The audit prompts (12, 19–22) verify; they do not substitute. |

## 3. Definition of done (every task)

A task is complete only when all of these pass locally and in CI:

```text
pnpm check        # astro check on .astro and .ts (0 errors), per ADR-030
pnpm lint         # eslint (0 errors) + prettier --check
pnpm test         # vitest unit/integration
pnpm build        # static build succeeds
pnpm check:registry  # registry validation
pnpm check:seo    # built-HTML SEO + link checks
pnpm test:e2e     # playwright incl. axe (for UI tasks)
```

Script names are the planned contract; T1.1 creates them. Until a script exists, say so explicitly rather than claiming it passed.

## 4. Reporting format (end of every task)

1. Task ID and what changed (files).
2. Checks run and their actual results (paste failures).
3. Assumptions made.
4. Anything not done, deferred or uncertain.
5. Docs updated.

## 5. Adding a new tool (summary)

Follow `docs/TOOLS.md §4 "Adding a tool"`. In short: registry entry (draft) → engine + tests → choose existing template → content file per `docs/AEO.md` → flip to `published` only when the publication checklist passes.

## 6. Git, pull request and approval workflow

Standing founder authorization (2026-12-17), applying to every implementation prompt unless the prompt says otherwise. It refines the "no commit, push … without authorization" default in `docs/PROMPT_GENERATION_RULES.md`.

**Authorized without per-step approval, only after the §3 checks relevant to the task pass locally:**

1. **Branch.** Create one task-specific branch from the latest `origin/main`, named `prompt-<id>-<short-kebab-summary>` (e.g. `prompt-14.0-ci-baseline-repair`, `prompt-14-xml-sql-tools`). Never commit directly to `main`.
2. **Commit.** Commit only files relevant to the current prompt (R2). Small, logical commits; message starts with `Prompt <id>:` and states what changed. Never commit secrets (R12), generated fixtures, benchmark/probe files or `dist*/` output.
3. **Push.** Push the branch to `origin`. No force-push except to your own unmerged task branch; never rewrite `main` history.
4. **Pull request.** Open a PR against `main` with: prompt/task IDs, summary of changes, local check results (the §4 report), known gaps, and any conflicts found under §1a. Mark it draft if any required check is incomplete.
5. **Monitor CI.** Watch the PR's GitHub Actions run to completion. Fix failures with new commits on the same branch (R14: never skip, weaken or delete a failing test). Report the final hosted CI result; a task is not done (§3) until hosted CI is green.
6. **Merge** (founder, 2026-12-22: "you can auto merge all prs"). Merge your own PR into `main` with a merge commit once every CI check on its current head commit has passed, it has no conflict and no unresolved review comment. If CI is red, pending or cancelled, do not merge. Afterwards watch the `main` run, which adds Firefox, WebKit and Lighthouse, and fix a failure at once.

Merging approves nothing else. If a PR needs a decision or approval from the list below or under §1a, get that first and leave the PR open until then.

**Still requires explicit, manual founder approval (never infer it from this section, a PR comment or CI result):**

- Production deployment, including any Cloudflare deploy, environment or secret change.
- DNS or domain changes.
- Content publication (flipping a tool/guide to `published`, making a route indexable, or anything that goes live to users or search engines).
- Destructive operations: deleting branches other than your own merged task branch, force-pushing shared branches, history rewrites, deleting data, files outside the task's scope, releases or tags, and changes to repository settings or branch protection.

If a task needs one of these, stop at the open, unmerged PR and state the pending approval in the report.
