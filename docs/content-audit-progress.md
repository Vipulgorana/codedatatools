# Content audit progress

Progress of the site-wide editorial pass requested by the founder on 2026-12-23. Rules: content-editorial-guidelines.md. Branch: `content/site-wide-editorial-improvements`, merged as PR 38 on 2026-12-23 with the founder's OK. Not deployed to production.

**Inventory:** 47 tools registered, 46 implemented and published in the registry, each with a page at `/<tool id>`. `html-minifier` is a draft without an engine or page: NOT APPLICABLE.

**Next action:** none for the text. Still open: the founder's sign-off of the new text (`review.date`), and engine fixes for the defects listed below. When a fix merges, update the page, its claims and its row here. A production deploy needs the founder.

## Tools

| Tool | Category | Batch | Audit | Content | Technical | Examples | SEO | Tests | Deployed | Live check | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [json-minifier](../src/content/tools/json-minifier.md) | json-tools | 1 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-to-csv](../src/content/tools/json-to-csv.md) | json-tools | 1 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [base64-encoder](../src/content/tools/base64-encoder.md) | encoding-tools | 1 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [css-minifier](../src/content/tools/css-minifier.md) | css-tools | 1 | PASS | PASS | CONDITIONAL PASS | PASS | PASS | PASS | 0146633 | PASS | CONDITIONAL PASS |
| [uuid-generator](../src/content/tools/uuid-generator.md) | generator-tools | 1 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-formatter](../src/content/tools/json-formatter.md) | json-tools | 2 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-validator](../src/content/tools/json-validator.md) | json-tools | 2 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-viewer](../src/content/tools/json-viewer.md) | json-tools | 2 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-repair](../src/content/tools/json-repair.md) | json-tools | 2 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-diff](../src/content/tools/json-diff.md) | json-tools | 2 | PASS | PASS | CONDITIONAL PASS | PASS | PASS | PASS | 0146633 | PASS | CONDITIONAL PASS |
| [json-escape](../src/content/tools/json-escape.md) | json-tools | 3 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-unescape](../src/content/tools/json-unescape.md) | json-tools | 3 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-to-typescript](../src/content/tools/json-to-typescript.md) | json-tools | 3 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-to-yaml](../src/content/tools/json-to-yaml.md) | json-tools | 3 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-to-xml](../src/content/tools/json-to-xml.md) | json-tools | 3 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [csv-to-json](../src/content/tools/csv-to-json.md) | json-tools | 4 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [xml-formatter](../src/content/tools/xml-formatter.md) | xml-tools | 4 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [xml-minifier](../src/content/tools/xml-minifier.md) | xml-tools | 4 | PASS | PASS | CONDITIONAL PASS | PASS | PASS | PASS | 0146633 | PASS | CONDITIONAL PASS |
| [xml-validator](../src/content/tools/xml-validator.md) | xml-tools | 4 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [xml-to-json](../src/content/tools/xml-to-json.md) | xml-tools | 4 | PASS | PASS | CONDITIONAL PASS | PASS | PASS | PASS | 0146633 | PASS | CONDITIONAL PASS |
| [sql-formatter](../src/content/tools/sql-formatter.md) | sql-tools | 5 | PASS | PASS | PASS | PASS | PASS | PASS | 5f1c26f | PASS | PASS |
| [sql-minifier](../src/content/tools/sql-minifier.md) | sql-tools | 5 | PASS | PASS | PASS | PASS | PASS | PASS | 5f1c26f | PASS | PASS |
| [css-formatter](../src/content/tools/css-formatter.md) | css-tools | 5 | PASS | PASS | PASS | PASS | PASS | PASS | 5f1c26f | PASS | PASS |
| [html-formatter](../src/content/tools/html-formatter.md) | html-tools | 5 | PASS | PASS | CONDITIONAL PASS | PASS | PASS | PASS | 5f1c26f | PASS | CONDITIONAL PASS |
| [html-viewer](../src/content/tools/html-viewer.md) | html-tools | 5 | PASS | PASS | PASS | PASS | PASS | PASS | 5f1c26f | PASS | PASS |
| [html-entity-encoder](../src/content/tools/html-entity-encoder.md) | html-tools | 6 | PASS | PASS | PASS | PASS | PASS | PASS | 5f1c26f | PASS | PASS |
| [html-entity-decoder](../src/content/tools/html-entity-decoder.md) | html-tools | 6 | PASS | PASS | PASS | PASS | PASS | PASS | 5f1c26f | PASS | PASS |
| [url-encoder](../src/content/tools/url-encoder.md) | encoding-tools | 6 | PASS | PASS | PASS | PASS | PASS | PASS | 5f1c26f | PASS | PASS |
| [url-decoder](../src/content/tools/url-decoder.md) | encoding-tools | 6 | PASS | PASS | PASS | PASS | PASS | PASS | 5f1c26f | PASS | PASS |
| [jwt-decoder](../src/content/tools/jwt-decoder.md) | encoding-tools | 6 | PASS | PASS | PASS | PASS | PASS | PASS | 5f1c26f | PASS | PASS |
| [base64-decoder](../src/content/tools/base64-decoder.md) | encoding-tools | 7 | PASS | PASS | PASS | PASS | PASS | PASS | 400df5b | PASS | PASS |
| [image-to-base64](../src/content/tools/image-to-base64.md) | encoding-tools | 7 | PASS | PASS | PASS | PASS | PASS | PASS | 400df5b | PASS | PASS |
| [base64-to-image](../src/content/tools/base64-to-image.md) | encoding-tools | 7 | PASS | PASS | PASS | PASS | PASS | PASS | 400df5b | PASS | PASS |
| [binary-translator](../src/content/tools/binary-translator.md) | encoding-tools | 7 | PASS | PASS | PASS | PASS | PASS | PASS | 400df5b | PASS | PASS |
| [hex-to-text](../src/content/tools/hex-to-text.md) | encoding-tools | 7 | PASS | PASS | PASS | PASS | PASS | PASS | 400df5b | PASS | PASS |
| [hash-generator](../src/content/tools/hash-generator.md) | developer-tools | 8 | PASS | PASS | PASS | PASS | PASS | PASS | 400df5b | PASS | PASS |
| [password-generator](../src/content/tools/password-generator.md) | generator-tools | 8 | PASS | PASS | PASS | PASS | PASS | PASS | 400df5b | PASS | PASS |
| [random-string-generator](../src/content/tools/random-string-generator.md) | generator-tools | 8 | PASS | PASS | PASS | PASS | PASS | PASS | 400df5b | PASS | PASS |
| [case-converter](../src/content/tools/case-converter.md) | text-tools | 8 | PASS | PASS | CONDITIONAL PASS | PASS | PASS | PASS | 400df5b | PASS | CONDITIONAL PASS |
| [word-counter](../src/content/tools/word-counter.md) | text-tools | 8 | PASS | PASS | PASS | PASS | PASS | PASS | 400df5b | PASS | PASS |
| [text-diff](../src/content/tools/text-diff.md) | text-tools | 9 | PASS | PASS | CONDITIONAL PASS | PASS | PASS | PASS | 7dea949 | PASS | CONDITIONAL PASS |
| [regex-tester](../src/content/tools/regex-tester.md) | developer-tools | 9 | PASS | PASS | PASS | PASS | PASS | PASS | 7dea949 | PASS | PASS |
| [cron-expression-parser](../src/content/tools/cron-expression-parser.md) | developer-tools | 9 | PASS | PASS | CONDITIONAL PASS | PASS | PASS | PASS | 7dea949 | PASS | CONDITIONAL PASS |
| [unix-timestamp-converter](../src/content/tools/unix-timestamp-converter.md) | developer-tools | 9 | PASS | PASS | PASS | PASS | PASS | PASS | 7dea949 | PASS | PASS |
| [yaml-to-json](../src/content/tools/yaml-to-json.md) | yaml-tools | 9 | PASS | PASS | PASS | PASS | PASS | PASS | 7dea949 | PASS | PASS |
| [yaml-formatter](../src/content/tools/yaml-formatter.md) | yaml-tools | 9 | PASS | PASS | PASS | PASS | PASS | PASS | 7dea949 | PASS | PASS |

`Deployed` shows the commit that first carried the page. Later deployments include it.

## Deployments to preview

| Batch | Commit | Deploy run | Worker version | Live check |
| --- | --- | --- | --- | --- |
| 1 | 0146633 | 51284877587 | 3483826c-6314-4343-81f6-06afb8a4e29e | PASS: check:live, 109 e2e tests, page checks on 20 pages |
| 2 | 0146633 | 51284877587 | 3483826c-6314-4343-81f6-06afb8a4e29e | PASS: check:live, 109 e2e tests, page checks on 20 pages |
| 3 | 0146633 | 51284877587 | 3483826c-6314-4343-81f6-06afb8a4e29e | PASS: check:live, 109 e2e tests, page checks on 20 pages |
| 4 | 0146633 | 51284877587 | 3483826c-6314-4343-81f6-06afb8a4e29e | PASS: check:live, 109 e2e tests, page checks on 20 pages |
| 5 | 5f1c26f | 51286240856 | d9bfbe5c-d03a-4950-bd71-c3e3b7143ca9 | PASS: check:live, 109 e2e tests, page checks |
| 6 | 5f1c26f | 51286240856 | d9bfbe5c-d03a-4950-bd71-c3e3b7143ca9 | PASS (same deployment) |
| 7 | 400df5b | 51287540585 | ec65f554-bb8a-4cd1-8a75-8d9f2ede33ab | PASS: check:live, 109 e2e tests |
| 8 | 400df5b | 51287540585 | ec65f554-bb8a-4cd1-8a75-8d9f2ede33ab | PASS: check:live, 109 e2e tests |
| 9 | 7dea949 | 51288987195 | 108878ac-76e6-4c20-9848-35bbc562d273 | PASS: check:live, 109 e2e tests |

## Defects and limitations found

Engines were not changed. The pages describe these for readers.

- **css-minifier:** removes spaces that change or break newer CSS: `& .item` becomes `&.item`, `@container name (…)` and `@scope … to (…)` become functions, and `+`/`-` lose their spaces in `abs()`, `mod()`, `hypot()`, `calc-size()` and `-webkit-calc()`. No error is shown. With cleanup on, an empty rule at the start of a block causes a false "Unexpected }" error. Needs an engine fix (`needsMinifiedSpace`, `minifyCss` in `src/engines/css-shared`).
- **json-diff:** Auto-compare has no size pause, unlike the other tools, so large documents are compared on every pause in typing. Invalid input shows the message without line and column. The page says both.
- **xml-minifier:** removes the space between two child elements when the parent holds no text of its own (`<p><b>A</b> <i>B</i></p>` becomes `<p><b>A</b><i>B</i></p>`), which joins words in running text. The old page claimed the opposite. `xml:space="preserve"` avoids it.
- **xml-to-json:** with Attribute prefix set to None, an attribute and a child element of the same name produce duplicate JSON keys without a warning.
- **html-formatter:** does not apply HTML optional end tags, so valid lists and paragraphs without closing tags are warned about (each warning twice) and indented as nested.
- **case-converter:** the programming styles keep dots and apostrophes inside words (`user.email` stays `user.email` in snake_case, `it's` stays `it's`), which gives invalid identifiers. The old page said punctuation is removed.
- **text-diff:** Auto-compare has no size pause (the same as JSON Diff), so large texts are compared on every pause in typing. The old page said it stopped at 256 KiB.
- **cron-expression-parser:** a day-of-month step such as `*/2` combined with a weekday is matched as either field, while Vixie-style cron requires both. The page says so.

## Notes

- The YAML Formatter page is the benchmark. Its own pass ran in a separate thread (PR 37), so this one reviewed it and left it unchanged.
- The image to Base64, Base64 to image, binary translator and hex to text pages already met the guidelines. Their text is kept and some claims are now tested.
- Final check of commit 7dea949 on the preview: all 46 pages (metadata, headings, structured data, links, FAQ, sample output, five widths in light and dark, console and failed requests), and one invalid input on each of 27 tools. No failures.
- Firefox, WebKit and Lighthouse passed in CI on `main` after the merge (`c3eecbe`, 2026-12-23). Not done: a manual screen reader check.
- `review.date` in the content files is unchanged. The founder approved the merge but has not signed off the new text.
