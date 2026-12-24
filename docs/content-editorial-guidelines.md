# Editorial guidelines for tool pages

Authoritative for: how the text of a tool page is researched, written and verified. Structure and content model: AEO.md. Metadata mechanics: SEO.md. Progress of the site-wide pass: content-audit-progress.md. Benchmark: `src/content/tools/yaml-formatter.md`.

## 1. Before writing
1. Read the engine (`src/engines/<module>/`), its tests, the island (`src/islands/workspace/<Tool>.tsx`) and the registry entry. Read shared modules once, then check what this tool configures differently.
2. Run the engine on realistic, edge and invalid input. Note defaults, exact messages, what is lost and what is refused.
3. Compare the output with the specification, a second parser or a known fixture. An engine agreeing with itself proves nothing.
4. Decide what this visitor wants to get done and where they get stuck. That decides the sections.

## 2. Voice
- Explain a familiar tool to another developer. Use short, direct sentences and name the consequence.
- Start with the task, not with "this tool is". Say what the reader sees, not how the code is built.
- Interface labels must match the island exactly.
- Write as people talk: contractions are fine, and sentences differ in length. A row of short, flat statements reads like a machine.
- No stock phrases, enthusiasm, invented users, statistics, comparisons or credentials. Few em dashes and semicolons.
- Use "always", "never", "all", "exactly", "safe" and "lossless" only when a test or specification supports them.
- Do not repeat the tool name or "in your browser" in every section.

## 3. Page content
- Required by the audits: definition, at least 3 steps, examples, 3 to 6 FAQs (YAML Formatter up to 10), an H2 containing "troubleshooting" (small tools may leave it out, see `NO_TROUBLESHOOTING_SECTION` in the audit), an H2 or H3 starting "Limits and …", the full error reference and primary references.
- Everything else depends on the tool. No word count. A small utility gets a short page.
- Give sections headings that fit the tool through `headings`. The workspace links to `#limits-and-resource-protection`, so keep that id on the limits heading.
- Set `showExampleSizes: false` unless size is the point of the tool.
- If the example input is a list of settings (`image=4032x3024 width=1200`), say it in words in `shown`. The page shows `shown`, and the engine still gets `input`.
- Image tools show real results in a `cdt-pictures` block. Make them with the tool itself, from a picture whose license allows it, and name the photographer.
- Examples use realistic data and default options, because the build runs the engine without options. Do not reuse a data set on another page.
- Troubleshooting starts from what the reader sees: the message or the symptom, the cause, then the fix. Codes stay in the reference.
- FAQs answer in the first sentence and cover real doubts. Do not repeat the same privacy or price question on every page.
- Link where another tool is the next step. Two to four links in the text are usually enough.

## 4. Accuracy
- Every input, output or message quoted in body text gets an entry in `tests/fixtures/tool-content-claims.ts`. `tests/unit/tool-content.test.ts` runs it and checks that the page still says it.
- Limits in tables use the row labels `Input size`, `Automatic processing` and `Output preview`, which are compared with the registry.
- Separate what the format requires from what this tool does.
- **Defects:** editorial work does not change engines. Describe the effect for the reader, add a claim for the current behaviour, list it in content-audit-progress.md and give the page CONDITIONAL PASS at most.
- **Privacy:** input is processed in the browser and not sent to our servers. Preferences, favorites and recent tools are stored in the browser. Never write that nothing is stored, that a page is anonymous or offline, or that it is safe for any confidential document.

## 5. Search and answers
- One page, one intent. Title starts with the tool name (tested; Unix Timestamp Converter and Number Base Converter lead with a more searched term instead, SEO_RESEARCH.md), at most 65 characters with the brand. Description: 160 characters or fewer, unique, and true.
- Say first what the reader gets. Do not add headings or questions only to hold a keyword.
- No FAQ, HowTo or rating markup (SEO.md §4).

## 6. Quality gate
A page passes when the claims are tested, no known defect misleads the reader, the page reads differently from its neighbours, and it was checked on the preview site at 360, 390, 768, 1024 and 1440 px in both themes. Statuses: PENDING, IN PROGRESS, PASS, CONDITIONAL PASS, BLOCKED, NOT APPLICABLE.

`review.date` in the content file is the founder's last sign-off. Do not change it for him.

## 7. Resuming after an interruption
1. Read content-audit-progress.md, then `git log` and `git status` on the branch it names.
2. Check that the last batch marked as deployed matches the preview site.
3. Continue with "Next action". Re-check a finished page only if its engine, content or registry entry changed since.
