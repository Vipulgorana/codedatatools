# Content audit progress

Progress of the site-wide editorial pass requested by the founder on 2026-12-23. Rules: content-editorial-guidelines.md. Branch: `content/site-wide-editorial-improvements`, one draft pull request, no merge and no production deploy.

**Inventory:** 47 tools registered, 46 implemented and published in the registry, each with a page at `/<tool id>`. `html-minifier` is a draft without an engine or page: NOT APPLICABLE.

**Next action:** Deploy batch 1 to preview and check it live, then write batch 2.

## Tools

| Tool | Category | Batch | Audit | Content | Technical | Examples | SEO | Tests | Deployed | Live check | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [json-minifier](../src/content/tools/json-minifier.md) | json-tools | 1 | PASS | PASS | PASS | PASS | PASS | PASS | PENDING | PENDING | IN PROGRESS |
| [json-to-csv](../src/content/tools/json-to-csv.md) | json-tools | 1 | PASS | PASS | PASS | PASS | PASS | PASS | PENDING | PENDING | IN PROGRESS |
| [base64-encoder](../src/content/tools/base64-encoder.md) | encoding-tools | 1 | PASS | PASS | PASS | PASS | PASS | PASS | PENDING | PENDING | IN PROGRESS |
| [css-minifier](../src/content/tools/css-minifier.md) | css-tools | 1 | PASS | PASS | CONDITIONAL PASS | PASS | PASS | PASS | PENDING | PENDING | IN PROGRESS |
| [uuid-generator](../src/content/tools/uuid-generator.md) | generator-tools | 1 | PASS | PASS | PASS | PASS | PASS | PASS | PENDING | PENDING | IN PROGRESS |
| [json-formatter](../src/content/tools/json-formatter.md) | json-tools | 2 | PASS | PASS | PASS | PASS | PASS | PASS | PENDING | PENDING | IN PROGRESS |
| [json-validator](../src/content/tools/json-validator.md) | json-tools | 2 | PASS | PASS | PASS | PASS | PASS | PASS | PENDING | PENDING | IN PROGRESS |
| [json-viewer](../src/content/tools/json-viewer.md) | json-tools | 2 | PASS | PASS | PASS | PASS | PASS | PASS | PENDING | PENDING | IN PROGRESS |
| [json-repair](../src/content/tools/json-repair.md) | json-tools | 2 | PASS | PASS | PASS | PASS | PASS | PASS | PENDING | PENDING | IN PROGRESS |
| [json-diff](../src/content/tools/json-diff.md) | json-tools | 2 | PASS | PASS | CONDITIONAL PASS | PASS | PASS | PASS | PENDING | PENDING | IN PROGRESS |
| [json-escape](../src/content/tools/json-escape.md) | json-tools | 3 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [json-unescape](../src/content/tools/json-unescape.md) | json-tools | 3 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [json-to-typescript](../src/content/tools/json-to-typescript.md) | json-tools | 3 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [json-to-yaml](../src/content/tools/json-to-yaml.md) | json-tools | 3 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [json-to-xml](../src/content/tools/json-to-xml.md) | json-tools | 3 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [csv-to-json](../src/content/tools/csv-to-json.md) | json-tools | 4 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [xml-formatter](../src/content/tools/xml-formatter.md) | xml-tools | 4 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [xml-minifier](../src/content/tools/xml-minifier.md) | xml-tools | 4 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [xml-validator](../src/content/tools/xml-validator.md) | xml-tools | 4 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [xml-to-json](../src/content/tools/xml-to-json.md) | xml-tools | 4 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [sql-formatter](../src/content/tools/sql-formatter.md) | sql-tools | 5 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [sql-minifier](../src/content/tools/sql-minifier.md) | sql-tools | 5 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [css-formatter](../src/content/tools/css-formatter.md) | css-tools | 5 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [html-formatter](../src/content/tools/html-formatter.md) | html-tools | 5 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [html-viewer](../src/content/tools/html-viewer.md) | html-tools | 5 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [html-entity-encoder](../src/content/tools/html-entity-encoder.md) | html-tools | 6 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [html-entity-decoder](../src/content/tools/html-entity-decoder.md) | html-tools | 6 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [url-encoder](../src/content/tools/url-encoder.md) | encoding-tools | 6 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [url-decoder](../src/content/tools/url-decoder.md) | encoding-tools | 6 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [jwt-decoder](../src/content/tools/jwt-decoder.md) | encoding-tools | 6 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [base64-decoder](../src/content/tools/base64-decoder.md) | encoding-tools | 7 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [image-to-base64](../src/content/tools/image-to-base64.md) | encoding-tools | 7 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [base64-to-image](../src/content/tools/base64-to-image.md) | encoding-tools | 7 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [binary-translator](../src/content/tools/binary-translator.md) | encoding-tools | 7 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [hex-to-text](../src/content/tools/hex-to-text.md) | encoding-tools | 7 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [hash-generator](../src/content/tools/hash-generator.md) | developer-tools | 8 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [password-generator](../src/content/tools/password-generator.md) | generator-tools | 8 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [random-string-generator](../src/content/tools/random-string-generator.md) | generator-tools | 8 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [case-converter](../src/content/tools/case-converter.md) | text-tools | 8 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [word-counter](../src/content/tools/word-counter.md) | text-tools | 8 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [text-diff](../src/content/tools/text-diff.md) | text-tools | 9 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [regex-tester](../src/content/tools/regex-tester.md) | developer-tools | 9 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [cron-expression-parser](../src/content/tools/cron-expression-parser.md) | developer-tools | 9 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [unix-timestamp-converter](../src/content/tools/unix-timestamp-converter.md) | developer-tools | 9 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [yaml-to-json](../src/content/tools/yaml-to-json.md) | yaml-tools | 9 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| [yaml-formatter](../src/content/tools/yaml-formatter.md) | yaml-tools | 9 | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |

`Deployed` shows the commit that first carried the page. Later deployments include it.

## Deployments to preview

| Batch | Commit | Deploy run | Worker version | Live check |
| --- | --- | --- | --- | --- |


## Defects and limitations found

Engines were not changed. The pages describe these for readers.

- **css-minifier:** removes spaces that change or break newer CSS: `& .item` becomes `&.item`, `@container name (…)` and `@scope … to (…)` become functions, and `+`/`-` lose their spaces in `abs()`, `mod()`, `hypot()`, `calc-size()` and `-webkit-calc()`. No error is shown. With cleanup on, an empty rule at the start of a block causes a false "Unexpected }" error. Needs an engine fix (`needsMinifiedSpace`, `minifyCss` in `src/engines/css-shared`).
- **json-diff:** Auto-compare has no size pause, unlike the other tools, so large documents are compared on every pause in typing. Invalid input shows the message without line and column. The page says both.

## Notes

- The YAML Formatter page is the benchmark. Its own pass ran in a separate thread (PR 37), so this one only reviews it.
- `review.date` in the content files is unchanged. The founder has not signed off the new text.
