# Prompt generation and review rules

This is a planning guide. A handoff does not authorize execution. In planning mode produce instructions only. Read the founder's current request, AGENTS.md and relevant sections of TASKS, TOOLS, DECISIONS and TESTING first. Use PROJECT_HANDOVER for leads, then inspect current code, tests and approvals. Report meaningful discrepancies. Do not invent missing specifications.

## Style and control

- One concise paste-ready block. Avoid repeated project history, decorative formatting, redundant blank lines, inflated praise and long progress logs. Do not create a historical prompt archive.
- Preserve numbered phases, original acceptance criteria and design decisions. State any additions, removals, deferrals or dependencies explicitly. The previous Formatter-only prompt narrowed 13 accidentally. Always account for all eleven tools in 13.
- Separate founder decisions from agent ideas. Only claim approval where evidence covers the current revision. Keep unapproved tools and content draft. Do not infer a grant from "looks good", a test fixture or a prior assistant's review.
- Ask only for genuine decisions under the repository instructions. Continue independent authorized work when a specific item is blocked. Standing founder authorization (`AGENTS.md §6`) permits task branch creation, commits, pushes, PRs and CI monitoring once local Definition of Done checks pass, and merging your own PR once hosted CI is green; production deployment, DNS, content publication, ad activation, and destructive operations require explicit manual founder approval. Do not modify Stitch exports.
- Use repository scripts and pinned dependencies. Inspect applicable ADRs before adding a package. Prefer targeted changes and measurable results. Never bypass CSP, weaken tests or remove coverage to pass.

## Reusable prompt skeleton

    Execute [ID and goal] in the existing CodeDataTools checkout. Read AGENTS.md and relevant roadmap, ADR, tool and test sections. Reconcile actual state. Preserve completed work and publication boundaries.
    Deliver [specific tools, routes, behavior, output semantics and exclusions]. Reuse [verified shared interfaces]. Handle [specific edge cases, precision, privacy, growth and cancellation limits].
    Apply the current Definition of Done. Test [unit properties, independent oracles, real browser workflows and measurements]. Compare to [baseline]. Fix confirmed defects and retest.
    Checkpoint TASKS.md after each batch. Record evidence, blockers and next unfinished step. Continue authorized independent tasks. Stop before [next phase].
    Report pass/conditional pass/fail by deliverable, changed files, tests run and skipped, regressions, review URLs, remaining decisions and release state.

## Historical acceptance checklist | 13A through 13E

Reported complete. Use these criteria to review the implementation. Do not rerun or reimplement the completed batch by default. For future authorized batches, start at the first verified gap. Do not pause merely because a batch finished. Keep local review URLs functional without publishing drafts. If a model limit interrupts work, resume from the checkpoint. A single instruction cannot guarantee uninterrupted execution.

### 13A
- Validator reuses the strict scanner in validation mode. Preserve input. Show line, column, offset and jump. Duplicate names warn separately. Accept top-level scalars. Avoid unsupported schema claims.
- Escape and Unescape share an explicit contract for surrounding quotes, empty strings, controls, backslashes, Unicode escapes and surrogate handling. Follow TOOLS.md. No evaluation, guessing or repeated processing. Verify round trips and accurate invalid escape locations.

### 13B
- CSV requires deterministic columns, headers, separators, quoting, multiline fields, Unicode, null/missing distinctions, mixed records and explicit nested/array rules. Address spreadsheet formula interpretation and document any export transformations.
- YAML needs safe type-preserving output, quoting of ambiguous scalars, multiline behavior and explicit duplicate/precision limitations. No unsafe tags.
- XML needs root and name rules, array and nested mapping, nulls, attributes, escaping and invalid-character handling. Never silently discard or overwrite values. Validate generated formats with independent readers where practical.

### 13C
- Viewer needs a keyboard-accessible tree, collapse/expand, search, copy path, inert text, precise numbers and duplicate-key representation. Bound rendered nodes and expand-all behavior.
- Diff needs two independent inputs, structural additions/removals/changes, navigation, summaries and non-color indicators. Define key order, array strategy, duplicate and numeric equality. Bound worst-case work and support cancellation.

### 13D
- TypeScript output needs deterministic names, quoted property names, collisions, nested shapes, unions, optional fields, mixed arrays and nulls. Explain inference limits. Compile representative generated declarations without executing input.
- Repair needs conservative supported syntax fixes, explicit change preview, confirmation and undo. Preserve source. Reject ambiguity, avoid invented values and revalidate through the strict scanner before success.

### 13E
- Verify all twelve tools together. Audit shared scanner regressions, isolation, resource limits, catalogue, aliases, search, task groups, links, breadcrumbs and distinct intent. Use isolated all-published fixtures. Check real draft exclusion separately.
- Keep each tool's own layout appropriate. Do not force a tree or two-input diff into the transform template. Test large outputs before allocating them. Confirm no user data leaks and no React/editor requests on discovery pages.
- Inspect actual desktop/mobile light/dark screenshots including empty, success and failure. Test keyboard, focus, responsiveness, stalled jobs and stale exports. Check both dev and optimized Wrangler fixtures. Include production and preview build guards and SEO checks. Review the full report before starting 14.

## Recovery and review

Record per tool in TASKS.md: stage, files, decisions, last passing command and environment, known failing/skipped checks, draft/review state, and exact next action. Keep entries short and update in place. Never record secrets or user payloads. Use targeted tests between changes, batch regression checks and a full final run. If interrupted, inspect tracked AND untracked work, verify prior changes, fix partial edits, continue from first missing criterion and avoid destructive resets.

Assess evidence separately for code, content, rendering, authorization and deployment. A pass on a dev fixture cannot prove a production route works. Report environment, sample size, skipped tests and uncertainty. A passing automated accessibility check does not establish manual sign-off.

## Next planning request | 14

After onboarding, wait for a request to draft the next implementation prompt. Preserve XML Formatter, XML Minifier, XML Validator, XML to JSON, SQL Formatter and SQL Minifier. Check repository constraints and approved dialects. Plan one sequential prompt with checkpoints and an audit unless actual blockers require a split.

- XML must preserve meaningful whitespace, mixed content, xml:space, namespaces, CDATA and comments as specified. Verify safe parsing with external retrieval disabled. Distinguish well-formedness from XSD validation. Document repeated nodes, attributes, mixed content and conversion losses.
- SQL transforms must preserve statements, literals, quoted identifiers, token boundaries, comments with semantic meaning, optimizer hints and dialect-specific syntax. Never execute user SQL. Test supported dialects independently.
- Retain the 13J regression suite, including test:e2e:json-tools. Require independent output checks, per-engine budgets and real browser verification for new tools. Distinguish tests actually executed from plans.

## Carry forward from 13F–13J

Test dev-only draft visibility before approval, production exclusion and post-approval discovery. Preserve independent parser tests. Check cold and warm loads separately from actual processing. Record size, shape, device, throttle, main-thread drift and cancellation behavior. A local build does not prove launch. Count HTML files, indexable canonical URLs and sitemap entries separately.
