# SEO research

Started as Prompt 12A. **Current build order: "Ranked build list (2026-12-23)" at the end.** Earlier sections are kept as evidence.

Evidence: founder-supplied Semrush Keyword Overview screenshots dated 16 December 2026, US desktop. Values are transcribed estimates. KD is Semrush's organic difficulty score. CPC is an advertiser metric in USD. Zero is the displayed figure. These rows overlap in search intent and cannot be summed into expected traffic.

| Keyword | US/mo | Global/mo | India/mo | US KD % | CPC |
|---|---:|---:|---:|---:|---:|
| json minifier | 1,000 | 12,100 | 3,600 | 26 | 0 |
| minify json | 1,900 | 13,300 | 3,600 | 20 | 0 |
| json compressor | 170 | 2,000 | 720 | 26 | 0 |
| json formatter | 74,000 | 672,200 | 246,000 | 61 | 5.02 |
| json beautifier | 12,100 | 219,200 | 110,000 | 81 | 11.32 |
| json validator | 14,800 | 110,000 | 27,100 | 85 | 8.84 |
| json parser | 5,400 | 79,700 | 27,100 | 74 | 4.11 |
| json viewer | 22,200 | 250,000 | 110,000 | 73 | 2.57 |
| json editor | 5,400 | 56,000 | 22,200 | 71 | 4.16 |

## Secondary opportunities from visible rows

| Query | US/mo | KD % | Proposed use |
|---|---:|---:|---|
| json formatter online | 5,400 | 16 | Verify against actual results before treating as easy |
| online json formatter | 4,400 | 88 | Same intended page, striking KD discrepancy |
| json minify | 1,900 | 32 | Minifier alias |
| beautify json | 2,400 | 53 | Formatter action language |
| validate json | 4,400 | 64 | Validator |
| json editor online | 9,900 | 40 | Research candidate outside original 40 |
| .json editor | 720 | 20 | Verify file intent |
| how to view a json file | 260 | 24 | Viewer guide candidate |
| how do i view a json file | 480 | 39 | Same guide |
| what does json parse do | 40 | 10 | Programming explanation, separate intent |

## Implementation guidance

- Keep /json-minifier with “JSON Minifier” H1 and “Minify JSON” action. Target minify json and json minifier together. Explain minification versus gzip. The screenshot placed CodeBeautify, JSONFormatter.org and JSONLint first for json minifier at that time. This is a snapshot, not an enduring ranking.
- Keep /json-formatter with “JSON Formatter” H1 and reported title “JSON Formatter Online – Beautify JSON | CodeDataTools”. Cover pretty printing, indentation, syntax checks and precise value handling. No separate beautifier page proposed.
- Validator should clarify syntax versus schema. Viewer should show how to inspect a real file and copy paths. Do not assume parser and editor are approved catalogue additions.
- Use original task-specific answers, working examples verified by engines, relevant limitations, visible FAQs and authoritative references. No generic padding, invented reviewer, fake ratings, SearchAction without a results URL or speculative AI markup. Preserve existing permitted schema types and links to published pages only.
- Planned reference sites include codebeautify.org, jsonformatter.org, jsonlint.com, jsoneditoronline.org, freeformatter.com, browserling.com, onlinetexttools.com, onlinejsontools.com, beautifier.io and epochconverter.com. A full gap analysis has not been completed.

## Resume research

Free Semrush bulk access failed for the founder. Google Keyword Planner was suggested for bulk demand. A ten-term entry limit was observed, and no CSV results were provided. Verify current UI and limits before promising capacity. Use a one-column Keyword CSV in Get search volume and forecasts where available. For ten-term batches prioritize json diff, json escape, json unescape, json to csv, json to xml, json to yaml, json to typescript, json repair, json formatter online and online json formatter.

Use US, English, Google, last 12 months as a comparable starting view. Keep India, UK, Canada and Australia separate. Record source, date, market, volume or range, monthly trends, KD source, advertiser competition, bids, top results, task intent, proposed page and uncertainty. Keep unavailable metrics blank. Close variants may share data. Cross-check key terms manually and with individual Semrush reports. Never substitute paid competition for organic KD. Compare top result overlap, product gaps and usefulness. Keep roadmap changes explicit.

Earlier research proposed weights of 30% ranking opportunity, 25% demand, 20% competitor weaknesses, 10% monetization potential, 10% implementation effort and 5% internal links. This is an unvalidated heuristic. Do not score incomplete rows as zero. Prompt 26 replaces hypotheses with actual site performance, especially queries in positions 4–20 with impressions and weak CTR.

## Post-13J action

All 12 JSON pages reportedly passed local production-mode checks. Validator and Viewer are now registry-published. No new keyword measurements accompanied 13J. Verify the Minifier title and description (64 and 166 characters reported) against project targets and exceptions. Preserve approved text unless revisions are authorized. Review seven related-link warnings for genuinely relevant destinations. XML and YAML each currently list one cross-category converter. Check category value and public sitemap counts. Research XML and SQL queries without inventing volume or difficulty.

## Prompt 26 first pass (2026-12-22)

First keyword and competitor pass under ADR-028, done before launch without paid tools. Nothing here authorizes a new tool: the shortlist below needs founder approval.

### Method and limits

Volumes come from the public Semrush overview page of each named site, which shows only its top five organic keywords for one country. Months are September to November 2026. Organic difficulty is not shown, so KD is blank rather than estimated. A keyword missing here was not visible, which does not mean low demand. Rows overlap in intent and cannot be summed.

Traffic estimates vary by source: for `jsonformatter.org` in November 2026, Semrush shows 2.36M visits and Similarweb shows 1.3M.

### Keywords for published tools

| Keyword | US/mo | Tool | Source |
|---|---:|---|---|
| password generator | 2,240,000 | Password Generator | [passwordsgenerator.net](https://www.semrush.com/website/passwordsgenerator.net/overview/) |
| word counter | 1,000,000 | Word Counter | [wordcounter.net](https://www.semrush.com/website/wordcounter.net/overview/) |
| word count | 246,000 | Word Counter | same |
| character count | 74,000 | Word Counter | same |
| random password generator | 74,000 | Password Generator | passwordsgenerator.net |
| json formatter | 74,000 | JSON Formatter | [jsonformatter.org](https://www.semrush.com/website/jsonformatter.org/overview/) |
| base64 decode | 40,500 | Base64 Decoder | [base64.guru](https://www.semrush.com/website/base64.guru/overview/) |
| diff checker | 27,100 | Text Diff | [diffchecker.com](https://www.semrush.com/website/diffchecker.com/overview/) |
| regex | 27,100 | Regex Tester | [regex101.com](https://www.semrush.com/website/regex101.com/overview/) |
| case converter | 22,200 | Case Converter | [convertcase.net](https://www.semrush.com/website/convertcase.net/overview/) |
| json viewer | 22,200 | JSON Viewer | jsonformatter.org |
| json validator | 18,100 | JSON Validator | [jsonlint.com](https://www.semrush.com/website/jsonlint.com/overview/) |
| xml formatter | 14,800 | XML Formatter | jsonformatter.org |
| base64 encode | 9,900 | Base64 Encoder | base64.guru |
| upper case converter | 9,900 | Case Converter | convertcase.net |
| crontab | 8,100 | Cron Expression Parser | [crontab.guru](https://www.semrush.com/website/crontab.guru/overview/) |
| url encoder | 6,600 | URL Encoder | [urlencoder.org](https://www.semrush.com/website/urlencoder.org/overview/) |
| regular expression tester | 6,600 | Regex Tester | regex101.com |
| sql formatter | 6,600 | SQL Formatter | [dpriver.com](https://www.semrush.com/website/dpriver.com/overview/) |
| url encode | 5,400 | URL Encoder | urlencoder.org |
| json lint | 5,400 | JSON Validator | jsonlint.com |
| sql query formatter | 4,400 | SQL Formatter | dpriver.com |
| yaml to json | 2,400 | YAML to JSON | [it-tools.tech](https://www.semrush.com/website/it-tools.tech/overview/) |
| token generator | 1,900 | Random String Generator | it-tools.tech |

`json validator` was 14,800 in the founder's December screenshot and 18,100 on the October page. Treat both as estimates. No volume was visible for UUID, JWT, Unix timestamp, HTML, CSS, JSON conversion or XML conversion keywords.

### Decisions this supports

- **ADR-016 (separate encoder and decoder pages) stands.** `base64 decode` and `base64 encode` have separate, different demand, and dedicated sites exist for each.
- **Titles.** 14 tool titles and the JSON Validator description now use the searched wording, or read more plainly and fit 60 characters with the site name. JSON Minifier is unchanged (founder-approved).
- **Word Counter and Password Generator** have the highest volumes and very strong incumbents. Do not plan traffic on them.

### Content gaps (proposals, not scheduled)

| Gap | Evidence | Proposal |
|---|---|---|
| No guide outside JSON | "what is a cron job" 110,000 and "what is a cron expression" 49,500 US/mo (crontab.guru) | Guide: how to read a cron expression |
| Cron Expression Parser cannot build a schedule | UptimeRobot offers a field builder, common examples and Quartz | Done 2026-12-23: builder and example table on the same page. Quartz is still not supported |
| Unix Timestamp Converter has no microseconds, batch input or start/end of day | epochconverter.com offers all of them | Built 2026-12-23 (TESTING.md §39) |
| Base64 Decoder never previews images | CodeBeautify lists Base64 to Image and Image to Base64 as popular | See the shortlist; needs a security decision |
| SQL Formatter had three dialects | T-SQL was out of scope in v1 | Done 2026-12-23: SQL Server added at the founder's request, before launch data |
| Encoding pages have no guide | base64 family above | Guide: Base64 encoding is not encryption |

### New tool shortlist (founder approval required)

Order weighs visible demand, how many competitors offer it, fit with existing templates and effort. Effort uses the TOOLS.md scale and is an estimate.

| # | Tool | Evidence | Effort | Note |
|---:|---|---|---|---|
| 1 | CSV to JSON | Offered by jsonformatter.org, jam.dev, toolpod.dev and tooldeck.net; completes the JSON to CSV pair; csvjson.com reported it as 72% of visits (2016) | M | No volume visible |
| 2 | HTML Viewer | "html viewer" 49,500 and "html viewer online" 9,900 US/mo; codeshack.io ranks second for both | M | Renders user HTML: needs an ADR and a SECURITY.md entry first |
| 3 | Hash Generator (SHA-256, SHA-512) | On toolpod.dev and tooldeck.net; SHA tools are listed as trending on CodeBeautify | S | Web Crypto covers SHA-2; MD5 needs own code |
| 4 | Image to Base64 and Base64 to Image | Both in CodeBeautify's popular list | S–M | Reverses the current no-image-preview rule |
| 5 | XML Viewer | In CodeBeautify's popular list | M | Could reuse the JSON tree |
| 6 | Markdown to HTML | Trending on CodeBeautify; offered by several sites | M | Parser needed; source output avoids rendering |
| 7 | JSON Schema Validator | On toolpod.dev and tooldeck.net; Validator page already has to explain it is not this | L | Large specification |
| 8 | Hex, binary and text converters | Several in CodeBeautify's popular list; "hex to text" 33,100 in Vietnam | S | US volume not visible |

HTML Minifier stays deferred (ADR-042). JSON Editor (9,900 US/mo for "json editor online" above) is better tested as an extension of JSON Viewer.

**Founder decision 2026-12-22:** 1, 2 and 3 are built and published in the registry; 2 uses the approved safety design (ADR-050). The others are not approved; see the second pass below for a revised order.

### Next measurement

Moved to the end of the second pass below.

## Prompt 26 second pass: remaining shortlist (2026-12-22)

Deeper look at shortlist items 4 to 8 above. **Proposal only: no tool here is approved, and nothing was built.** Same method and limits as the first pass: US volumes from the five keywords on public Semrush overview pages, no KD, and rows that overlap in intent and cannot be summed. A position is the rank Semrush shows for that site.

### Demand found

| Keyword | US/mo | Position of the source site | Month | Source |
|---|---:|---:|---|---|
| binary translator | 135,000 | 13 | Sep 2026 | [convertbinary.com](https://www.semrush.com/website/convertbinary.com/overview/) |
| binary to text | 33,100 | 9 | Sep 2026 | same |
| binary in text | 8,100 | 3 | Sep 2026 | same |
| hex to decimal | 18,100 | 2 | Nov 2026 | [binaryhexconverter.com](https://www.semrush.com/website/binaryhexconverter.com/overview/) |
| decimal to hex | 9,900 | 1 | Nov 2026 | same |
| hex to binary | 8,100 | 1 | Nov 2026 | same |
| image to base64 | 1,900 | 1 | Nov 2026 | [base64-image.de](https://zh.semrush.com/website/base64-image.de/overview) |
| base64 image | 1,600 | 1 | Nov 2026 | same |
| base64 image encoder | 880 | 1 | Nov 2026 | same |
| markdown to html | 1,900 | 1 | Oct 2026 | [markdowntohtml.com](https://www.semrush.com/website/markdowntohtml.com/overview/) |
| markdown converter | 880 | 2 | Oct 2026 | same |
| md to html | 720 | 1 | Oct 2026 | same |

- **No US volume was visible** for "base64 to image", "hex to text" (33,100 is Vietnam only), "xml viewer" or "json schema validator". That is missing data, not zero demand.
- "hex converter" (823,000) and "binary converter" (1,220,000) appear on [browserling.com](https://www.semrush.com/website/browserling.com/overview/). Their intent is unclear (number bases, text or colours), so they are not used as evidence.

### Competitors and gaps

| Candidate | What competitors do | Gap we could fill |
|---|---|---|
| Image to Base64 | [base64-image.de](https://base64-image.de/), first for its shown keywords, uploads files to its server and limits guests to 1 MB each | Local processing and a larger limit. Others, such as codeshack.io, may already work locally |
| Base64 to Image | [codeshack.io](https://codeshack.io/base64-to-image-converter/) works locally, detects the real format, accepts CSS and `<img>` input and warns on a wrong header | Little: matching it is the realistic goal |
| Binary and hex text | [convertbinary.com](https://www.convertbinary.com/text-to-binary/) describes ASCII only; it and [browserling.com](https://www.browserling.com/tools/hex-to-text) do not describe error handling. [convertcase.net](https://convertcase.net/hex-to-text-converter/) supports UTF-8 | Correct UTF-8 both ways and the position of the first bad byte |
| Markdown to HTML | [dillinger.io](https://dillinger.io/markdown-to-html) converts locally with GFM tables, sanitizing and live preview | Little: no visible weakness in the strongest page checked |
| XML Viewer | [codeshack.io](https://codeshack.io/xml-viewer/) has a tree, table view, search, XPath and CSV export, all local | Little on features; ours would mainly complete the XML category |
| JSON Schema Validator | [jsonschemavalidator.net](https://www.jsonschemavalidator.net) (drafts 3 to 2020-12) and [liquid-technologies.com](https://www.liquid-technologies.com/online-json-schema-validator) (512 KB) validate on their servers; the latter says data may be retained. [mockoon.com](https://mockoon.com/tools/json-schema-validator/) says it runs in the browser | Private validation with exact error locations: the clearest fit with our privacy position |

### Proposed order

Judgement, not a computed score: too many volumes are missing for the weights above. Effort uses the TOOLS.md scale and is an estimate.

| # | Tool | Effort | Why here | Needed first |
|---:|---|---|---|---|
| 1 | Image to Base64, with Base64 to Image as its pair | S + S | Measured demand with developer intent, the top site uploads files, and the Base64 engine and file input exist | ADR to change "decoded binary never rendered", for images only |
| 2 | Binary Translator (text to binary and back), with Hex to Text on its own page | S + S | Largest visible demand and little code. Not a traffic plan: a dedicated site is only 13th for the main term, and much of the audience is probably not developers | Nothing |
| 3 | JSON Schema Validator | L | Best privacy gap and links to 13 JSON tools, but no volume and the most work | Volume check; dependency ADR |
| 4 | Markdown to HTML | M | Measured but small demand, strong free competitors | Dependency ADR, or an in-house parser |
| 5 | XML Viewer | M | Parser and tree view can be reused, but there is no volume and a strong competitor | Volume check |

Changes from the first pass: JSON Schema Validator moves up because two known validators send data to a server, binary and hex move up on demand, and XML Viewer moves down.

**Recommendation:** approve 1 and 2 as the next batch. Hold 3 to 5 until volumes or Search Console data exist. The production launch matters more than any of them: without it no tool can earn a visit, and the current pages produce no query data.

**Founder decision 2026-12-22:** 1 and 2 are approved to build (ADR-051), and publishing them was approved on 2026-12-23. 3 to 5 stay on hold. **Update 2026-12-23:** the founder approved building the rest of the shortlist. JSON Schema Validator is built (ADR-056). Publishing was approved the same day.

**Founder decision 2026-12-23:** 3 to 5 are approved to build. Keyword Planner (all locations) puts "xml viewer" and "xml viewer online" at 10,000 to 100,000 searches a month each. XML Viewer is built (ADR-054). Publishing was approved the same day.

**New candidate, not on the shortlist:** a Number Base Converter (hex, decimal, binary) has 18,100, 9,900 and 8,100 US searches for its three main terms, but one dedicated site already ranks first or second for them. Built and published in the registry on 2026-12-23 after the founder asked for all the new tools.

### Technical notes for a later build

- **Base64 to Image:** the site CSP already allows `img-src 'self' data: blob:`. Browsers disable scripts and external resources in an SVG shown [as an image](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_Image), so an `<img>` is enough and inline SVG stays banned. The ADR should also cover format detection from the bytes and very large pixel dimensions.
- **Image to Base64:** must differ from Base64 Encoder, which already accepts files: data URI, HTML and CSS output, preview and size increase.
- **JSON Schema Validator:** Ajv compiles schemas at runtime and [needs `unsafe-eval`](https://ajv.js.org/security.html), which our CSP and R9 forbid. `@cfworker/json-schema` 4.1.9 (MIT, no dependencies listed on npm) covers [drafts 4, 7, 2019-09 and 2020-12](https://json-schema.org/tools) and is the first to evaluate; whether it runs under our CSP is not tested. Patterns in a schema need the Regex Tester's worker timeout.
- **Markdown to HTML:** built as Markdown Viewer, which covers viewer, preview and HTML searches (ADR-055). Its preview parses no HTML, so it needs neither the frame of ADR-050 nor its CSP exception.

### Next measurement

Get US and India volumes and KD from Google Keyword Planner or Semrush for: base64 to image, hex to text, text to binary, xml viewer, json schema validator and markdown viewer, plus uuid generator, jwt decoder, epoch converter and html formatter. After launch, replace this list with Search Console queries in positions 4 to 20.

## Keyword Planner export: worldwide ranges (2026-12-23)

Source: Google Keyword Planner historical metrics, exported by the founder. All locations (confirmed by the founder, the file does not state it), December 2025 to November 2026. 49 of the 50 submitted keywords came back: "minify html" is missing.

**Limits.** The account sees ranges, not exact volumes. The file gives one figure per range (500,000, 50,000, 5,000, 500 or 50), read here as the ranges below. A yearly change of -90% or 900% in the file means a move by one range, not a measured change. Close variants may share data. The file has no organic difficulty (KD), and its "Competition" column is about advertisers. Compare worldwide ranges with the US figures above only roughly.

| Searches per month | Keywords |
|---|---|
| 100K–1M | epoch converter, hex to decimal, html viewer, json validator, jwt decoder, markdown viewer, uuid generator |
| 10K–100K | base64 to image, binary to decimal, cron expression, csv to json, decimal to binary, decimal to hex, hex to binary, hex to text, html formatter, html minifier, image to base64, json editor online, json to csv, markdown preview, markdown to html, sql formatter, text to binary, unix timestamp converter, xml to json, xml viewer, xml viewer online, yaml formatter, yaml validator |
| 1K–10K | cron expression generator, cron job every 5 minutes, css minifier, hash generator, json schema generator, json schema validator, json to typescript, markdown to html converter, number base converter, sha256 generator, what is a cron job, what is base64 encoding |
| 100–1K | cron expression examples, json schema validator online, sql server formatter, t sql formatter |
| 10–100 | cron schedule builder, epoch time in microseconds, is base64 encryption |

### What this changes

- **New tools.** Markdown Viewer moves to first: "markdown viewer" is the largest term for a tool we do not have, and it moved up one range in a year. XML Viewer has visible demand for the first time. JSON Schema Validator moves down: 1K–10K, one range lower than a year ago. "number base converter" is also 1K–10K; the demand is in the single conversions, where dedicated sites already rank first or second. This replaces the "Proposed order" of the second pass.
- **Founder decision 2026-12-23:** after seeing these figures, he approved continuing "with all the tools". Markdown Viewer, XML Viewer, JSON Schema Validator and Number Base Converter are built. He approved publishing them the same day ("publish everything you build").
- **Unix Timestamp Converter.** "epoch converter" is one range above "unix timestamp converter", so give that wording more weight. "epoch time in microseconds" is 10–100.
- **Cron.** "cron expression generator" is 1K–10K and "cron schedule builder" 10–100, so call the builder a generator where it reads naturally. "what is a cron job" is 1K–10K worldwide, which contradicts the 110,000 US searches in the first pass. Do not plan guide traffic on the higher figure.
- **Base64 guide.** "is base64 encryption" is 10–100 and "what is base64 encoding" 1K–10K. The guide is worth having for accuracy, not for traffic.
- **SQL Server.** Both dialect terms are 100–1K.

### Next measurement

This replaces the Keyword Planner request above. Next: Search Console queries after launch. KD still needs Semrush or a similar source.

## Ranked build list (2026-12-23)

This replaces the earlier proposed orders. It has two parts: changes to pages we have, and new tools. The founder allowed recommended work and publishing in the registry on 2026-12-23. Production deployment still needs his approval.

### What the evidence can and cannot say

- **Nothing here predicts a ranking.** The site is not live, so there is no Search Console data. The order is a judgement from visible demand, how distinct the task is, and effort.
- US volumes are from public Semrush overview pages, which show at most five keywords per site. Worldwide ranges are from the Keyword Planner export above. The two cannot be added or compared directly.
- KD is unknown for every new tool below. Position is the rank of the source site, not ours.
- Pages for curlconverter.com, json2csharp.com, jsonpath.com, chmod-calculator.com, transform.tools and quicktype.io could not be read. Missing data is not low demand.

### New demand found

| Keyword | US/mo | Position of the source site | Month | Source |
|---|---:|---:|---|---|
| svg viewer | 5,400 | 1 | Nov 2026 | [svgviewer.dev](https://it.semrush.com/website/svgviewer.dev/overview) |
| svg document viewer | 4,400 | 1 | Nov 2026 | same |
| svg file viewer | 2,900 | 1 | Nov 2026 | same |
| svg reader | 2,400 | 1 | Nov 2026 | same |
| svg to png | 33,100 | 6 | Nov 2026 | same |
| rgb color picker | 27,100 | 8 | Nov 2026 | [rgbacolorpicker.com](https://www.semrush.com/website/rgbacolorpicker.com/overview/) |
| rgba color picker | 1,600 | 1 | Nov 2026 | same |
| hex to rgba | 1,300 | 1 | Nov 2026 | same |
| html minifier | 1,300 | 2 | Nov 2026 | [minifier.org](https://zh.semrush.com/website/minifier.org/overview) |
| minify html | 1,300 | 2 | Nov 2026 | same |
| html viewer online | 9,900 | 10 | Nov 2026 | same |
| remove line breaks | 2,400 | 1 | Oct 2026 | [textfixer.com](https://www.semrush.com/website/textfixer.com/overview/) |

"hex converter" (823,000) and "binary converter" (1,220,000) are still not used: their intent is unclear.

### New tools, in build order

| # | Tool | Evidence | Effort | What it must do to deserve a page |
|---:|---|---|---|---|
| 1 | **SVG Viewer** | Four viewer terms from 2,400 to 5,400 US/mo, one clear intent, nothing like it on the site | M | Open a file or paste code, zoom, light, dark and checkerboard background, size and `viewBox`, plain warnings for scripts and external files. Reuse `ImagePreview.tsx` and `image-shared`: under ADR-051 an SVG is only ever drawn in `<img>` |
| 2 | **YAML Validator** | "yaml validator" 10K–100K worldwide, the same range as "yaml formatter"; it fell one range in a year | S | Give a verdict and the exact line and column, and never rewrite the file. Also warn about duplicate keys and values that YAML 1.1 parsers read differently (`yes`, `no`, `on`, `off`). Say that it checks syntax, not a Kubernetes or other schema. Move the "yaml validator" alias here from YAML Formatter |
| 3 | **SVG to PNG** | "svg to png" 33,100 US/mo, but the first site for "svg viewer" is only sixth here | S after 1 | Its own page because the output differs: width, height, scale, transparent or solid background, download. Build after 1 and link both ways. Test canvas export in WebKit and with `foreignObject` first |
| 4 | **Color Converter** (HEX, RGB, HSL, OKLCH) | "hex to rgba" 1,300 and "rgba color picker" 1,600 US/mo. Google has shown [its own converter](https://searchengineland.com/google-puts-rgb-hex-color-converter-search-results-rgb-hex-queries-260832) since 2016, so many searches may end without a click | M | One page for all formats, alpha included, plus a contrast ratio. It gives the two-tool CSS category a third member |
| 5 | **JSON Schema Generator** | "json schema generator" 1K–10K worldwide, same as the validator | M | Infer a 2020-12 schema from a sample. Evaluate the inference in `json-to-typescript`. Say that a schema guessed from one sample needs review, and offer the validator next |
| 6 | **Remove Duplicate Lines** (with sort and trim) | No volume visible for the main term; "remove line breaks" is 2,400 US/mo. Offered by convertcase.net and w3schools.com | S | One page with options, not one page per option |

**Needs the founder: HTML Minifier.** "html minifier" is 10K–100K worldwide and 1,300 US/mo. ADR-042 rejected an in-house version because it could silently change pages, and that risk is unchanged. A limited version that only removes comments and shortens whitespace, and leaves `pre`, `textarea`, scripts and styles alone, might avoid it, but it needs a new ADR that replaces ADR-042.

**Hold, no demand visible:** JavaScript formatter or minifier (also needs a full parser), cURL converter, JSONPath tester, chmod calculator, subnet calculator (built 2026-12-24 after new figures), TOML converter, JSON to TOON (many launches, no measured searches). **Hold, large:** editing in JSON Viewer ("json editor online" 9,900 US/mo, KD 40, 10K–100K worldwide) is the best of these once 1 to 3 are done.

**Do not build:** separate pages for "hex to decimal", "decimal to binary" and similar pairs. Number Base Converter already does them all, and near-identical pages for similar queries are what Google calls [doorway abuse](https://developers.google.com/search/docs/essentials/spam-policies).

### Existing pages, in order

Measured on the preview build of `2f99d78`: 80 sitemap pages, titles, descriptions, visible words in `<main>`, and links from other pages' `<main>`.

| # | Change | Evidence | Effort |
|---:|---|---|---|
| 1 | **Category pages.** Give each its own search title and a full description. Expand SQL, CSS, Text and Generators with help on choosing between the tools | Titles are only the category name ("CSS Tools"). Descriptions are 22 to 89 characters. SQL has 46 visible words, CSS 44, Text 76, Generators 104; JSON has 432 | S |
| 2 | **HTML Viewer:** a full-page preview and a tablet width next to "Phone width" | Largest clear-intent term we have: "html viewer" 49,500 US/mo and 100K–1M worldwide. [codeshack.io](https://codeshack.io/html-viewer/) has both. Keep scripts off (ADR-050) and say so early | S–M |
| 3 | **Unix Timestamp Converter:** lead the title with "Epoch Converter"; keep the H1 | "epoch converter" is 100K–1M, "unix timestamp converter" 10K–100K | S |
| 4 | **Number Base Converter:** lead the title with "Hex to Decimal"; keep the H1 | "hex to decimal" is 100K–1M, "number base converter" 1K–10K. Dedicated sites hold the top places | S |
| 5 | **Cron page:** say "generator" in the title instead of "schedule builder" | "cron expression generator" is 1K–10K, "cron schedule builder" 10–100 | S |
| 6 | **Links** to SQL Minifier, SQL Formatter, CSS Minifier, CSV to JSON, Regex Tester, Password Generator and the two image tools, where a reader would want them | 3 or 4 pages link to each | S |
| 7 | **Guide: how to open and view a JSON file**, linked to JSON Viewer | "how do i view a json file" 480 (KD 39) and "how to view a json file" 260 (KD 24) US/mo. Small, but among the lowest KD we have measured | S |

Titles stay within 60 characters with the site name, and a new title must describe what the page really does. Do not rewrite pages only to make them longer.

### What will matter more than any item above

- **The production launch.** A `noindex` preview earns no visits and no query data. After launch, submit the sitemap in Search Console and rework this list from queries in positions 4 to 20.
- **Being useful in a way others are not.** Google's [guide for its AI features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) (updated 2026-12-02) asks for content that is not a commodity. It says special files such as `llms.txt`, special markup and splitting text into small pieces are not needed. Our real differences are exact error positions, lossless numbers and local processing.
- **Not publishing for volume.** Google's spam policy covers many pages made mainly to rank. Each tool above needs its own task, tests and text, or it should not ship.
- **Genuine mentions** from people who use the tools. No bought links, fake reviews or invented usage numbers.
