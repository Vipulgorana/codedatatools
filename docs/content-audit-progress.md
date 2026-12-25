# Content audit progress

Progress of the site-wide editorial pass requested by the founder on 2026-12-23. Rules: content-editorial-guidelines.md. Branch: `content/site-wide-editorial-improvements`, merged as PR 38 on 2026-12-23 with the founder's OK. Not deployed to production.

**Inventory:** 46 tools covered, each with a page at `/<tool id>`. `html-minifier` is a draft without an engine or page: NOT APPLICABLE. Markdown Viewer, XML Viewer, Number Base Converter, JSON Schema Validator, SVG Viewer, Subnet Calculator, Lorem Ipsum Generator, Image Converter, Image Compressor, Image Resizer, Image Color Picker, Images to PDF, SVG to PNG, Color Converter, JSON Schema Generator, Remove Duplicate Lines, YAML Validator, QR Code Generator, CSV to Excel, Excel to CSV, cURL Converter, JSONPath Tester, Chmod Calculator, JSON to C#, JSON to Java, JSON to Python, JSON to Go, JSON to Kotlin, JSON to Dart, TOML to JSON, JSON to TOML, JWT Encoder, Bcrypt Generator, PX to REM Converter, Invisible Character and Invisible Character Detector came after this pass and are not in the table.

**Next action:** none for the pages. Still open: the founder's sign-off of the new text (`review.date`). A production deploy needs the founder.

## Tools

| Tool | Category | Batch | Audit | Content | Technical | Examples | SEO | Tests | Deployed | Live check | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [json-minifier](../src/content/tools/json-minifier.md) | json-tools | 1 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-to-csv](../src/content/tools/json-to-csv.md) | json-tools | 1 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [base64-encoder](../src/content/tools/base64-encoder.md) | encoding-tools | 1 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [css-minifier](../src/content/tools/css-minifier.md) | css-tools | 1 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [uuid-generator](../src/content/tools/uuid-generator.md) | generator-tools | 1 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-formatter](../src/content/tools/json-formatter.md) | json-tools | 2 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-validator](../src/content/tools/json-validator.md) | json-tools | 2 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-viewer](../src/content/tools/json-viewer.md) | json-tools | 2 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-repair](../src/content/tools/json-repair.md) | json-tools | 2 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-diff](../src/content/tools/json-diff.md) | json-tools | 2 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-escape](../src/content/tools/json-escape.md) | json-tools | 3 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-unescape](../src/content/tools/json-unescape.md) | json-tools | 3 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-to-typescript](../src/content/tools/json-to-typescript.md) | json-tools | 3 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-to-yaml](../src/content/tools/json-to-yaml.md) | json-tools | 3 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [json-to-xml](../src/content/tools/json-to-xml.md) | json-tools | 3 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [csv-to-json](../src/content/tools/csv-to-json.md) | json-tools | 4 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [xml-formatter](../src/content/tools/xml-formatter.md) | xml-tools | 4 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [xml-minifier](../src/content/tools/xml-minifier.md) | xml-tools | 4 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [xml-validator](../src/content/tools/xml-validator.md) | xml-tools | 4 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [xml-to-json](../src/content/tools/xml-to-json.md) | xml-tools | 4 | PASS | PASS | PASS | PASS | PASS | PASS | 0146633 | PASS | PASS |
| [sql-formatter](../src/content/tools/sql-formatter.md) | sql-tools | 5 | PASS | PASS | PASS | PASS | PASS | PASS | 5f1c26f | PASS | PASS |
| [sql-minifier](../src/content/tools/sql-minifier.md) | sql-tools | 5 | PASS | PASS | PASS | PASS | PASS | PASS | 5f1c26f | PASS | PASS |
| [css-formatter](../src/content/tools/css-formatter.md) | css-tools | 5 | PASS | PASS | PASS | PASS | PASS | PASS | 5f1c26f | PASS | CONDITIONAL PASS |
| [html-formatter](../src/content/tools/html-formatter.md) | html-tools | 5 | PASS | PASS | PASS | PASS | PASS | PASS | 5f1c26f | PASS | PASS |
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
| [case-converter](../src/content/tools/case-converter.md) | text-tools | 8 | PASS | PASS | PASS | PASS | PASS | PASS | 400df5b | PASS | PASS |
| [word-counter](../src/content/tools/word-counter.md) | text-tools | 8 | PASS | PASS | PASS | PASS | PASS | PASS | 400df5b | PASS | PASS |
| [text-diff](../src/content/tools/text-diff.md) | text-tools | 9 | PASS | PASS | PASS | PASS | PASS | PASS | 7dea949 | PASS | PASS |
| [regex-tester](../src/content/tools/regex-tester.md) | developer-tools | 9 | PASS | PASS | PASS | PASS | PASS | PASS | 7dea949 | PASS | PASS |
| [cron-expression-parser](../src/content/tools/cron-expression-parser.md) | developer-tools | 9 | PASS | PASS | PASS | PASS | PASS | PASS | 7dea949 | PASS | PASS |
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

## Defects found and fixed

Fixed in the engines after the editorial pass (2026-12-23), with tests. The pages were changed to match. Each fix was tried again on the preview on 2026-12-23 (deploy run 51355816221, commit 9241662), and all eleven pages gave the corrected result. CSS Formatter stays at CONDITIONAL PASS until the comment fix below is checked on the preview.

- **css-minifier:** removed spaces with a meaning (`& .item`, `@container name (…)`, `@scope … to (…)`, `+` and `-` outside `calc()`), and stopped with a false "Unexpected }" for an empty rule at the start of a block. It now removes a space only where that is known to be safe.
- **css-formatter:** wrote `.btn.active` as `.btn .active`, and `.a:hover :focus` as `.a:hover:focus`, which select other elements. Found while fixing the minifier. The page never mentioned it.
- **css-formatter (second fix):** put a comment inside a selector on its own line, so `.a/* x */.b` became a descendant selector. A comment inside a selector or declaration now stays in place. 30,000 generated stylesheets, read by Chromium before and after formatting, gave the same rules; the old version changed 4,538 of them.
- **xml-minifier:** removed the space in `<b>A</b> <i>B</i>`. White space without a line break between two elements now stays. The formatter puts such elements on separate lines, which keeps them apart; its page says so.
- **xml-to-json:** wrote the same key twice when an attribute or the text shared a name with a child element.
- **html-formatter:** ignored optional end tags, so valid lists and paragraphs were indented as nested and warned about.
- **case-converter:** kept dots and apostrophes in the programming styles.
- **text-diff, json-diff:** Auto-compare had no size pause.
- **cron-expression-parser:** matched either day field for `*/2` with a weekday. See ADR-046.
- **yaml-formatter:** moved comments out of inline lists, and rewrote an unquoted `{{ name }}` without a warning (the warning also appears in yaml-to-json).

## Known limitations

- **json-diff:** invalid input shows the message without line and column. The page says so.
- **sql-formatter, sql-minifier:** the spacing rules changed after the live check in the table (TESTING.md §41).

## Notes

- The YAML Formatter page is the benchmark. Its own pass ran in a separate thread (PR 37), so this one reviewed it and left it unchanged.
- The image to Base64, Base64 to image, binary translator and hex to text pages already met the guidelines. Their text was kept then, and rewritten on 2026-12-24 (ADR-075).
- Final check of commit 7dea949 on the preview: all 46 pages (metadata, headings, structured data, links, FAQ, sample output, five widths in light and dark, console and failed requests), and one invalid input on each of 27 tools. No failures.
- Firefox, WebKit and Lighthouse passed in CI on `main` after the merge (`c3eecbe`, 2026-12-23). Not done: a manual screen reader check.
- `review.date` in the content files is unchanged. The founder approved the merge but has not signed off the new text.
