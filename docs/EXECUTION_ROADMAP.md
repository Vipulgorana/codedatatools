# Execution roadmap | CodeDataTools

Source: CodeDataTools_End_to_End_Development_Roadmap.pdf, handbook sections 07–09 and 15. Numbers 00–26 are original. Lettered checkpoints are later conversation additions. Tool numbers in the second table are catalogue IDs in the PDF, separate from prompt numbers. Use the repository registry for actual IDs and URLs. Rows 14–26 were updated on 2026-12-23; TASKS.md stays authoritative.

## Sequence and handoff state

| Prompt | Deliverable | Last known state |
|---|---|---|
| 00 | Read-only Stitch discovery, assets and 12 mockups | Prior discovery reported. Later MCP authentication failed, use local exports |
| 01 | Requirements, architecture and planning documents | Reported complete |
| 02 | Architecture audit and contradictions | Reported complete |
| 03 | Repository, dependencies, local checks, CI configuration | Local checks passed. Hosted CI unverified |
| 04 | Tokens, primitives, icon/font licenses, brand derivatives | Implemented |
| 05 | Tool registry, routes, validation and draft filtering | Implemented |
| 06 | Metadata, initial HTML, readiness, redirects, sitemap and robots | Implemented |
| 07 | Global layout, system/light/dark themes, accessible navigation | Implemented locally. Remote preview deferred |
| 08 | Homepage, directory, categories and responsive discovery | Implemented |
| 09 | Search, favorites, recent history and directory controls | Implemented |
| 10 | Workspace, editor, controller, worker protocol, inactive ad slot | Implemented. Previously blocked fixture suite subsequently passed |
| 11 | JSON Minifier reference implementation | Implemented after interrupted session and recovery |
| 11A | Editorial, example layout and UX refinements | Reported complete |
| 12 | Reference audit, performance baseline and local preview | Reported pass. Verify approval evidence before release |
| 12A | Prelaunch keyword and competitor research | Overtaken by the first pass in 26 |
| 13 | Remaining eleven JSON tools | All 11 additional tools reported published in 13I |
| 13A | Validator, Escape, Unescape | Reported pass |
| 13B | JSON to CSV, YAML, XML | Reported pass |
| 13C | Viewer and Diff | Reported pass |
| 13D | TypeScript generation and Repair | Reported pass |
| 13E | Integration, design, content and regression audit across all 12 | Reported pass. See audit questions in PROJECT_HANDOVER.md |
| 13F | Development discovery, converter verification, performance | Reported complete |
| 13G | Interaction, accessibility and responsive checks | Reported complete, manual checks open |
| 13H | Metadata and founder review package | Reported complete, keyword research open |
| 13I | Publish 11 approved drafts in registry | Reported complete, verify records |
| 13J | Regression and migration checkpoint | Reported pass, reconcile page count |
| 14 | XML and SQL, six utilities | Done, merged 2026-12-18 |
| 15 | Encoding and decoding, five utilities | Done, merged 2026-12-18 |
| 16 | HTML and CSS, six utilities | Done, merged 2026-12-18. Five built, `html-minifier` deferred per ADR-042 |
| 17 | Generators and text, six utilities | Done, merged 2026-12-18 |
| 18 | YAML and advanced utilities, five utilities | Done, merged 2026-12-22 |
| 19 | Content, guide and link audit, reviewer sign-off, resolve required site pages | Done 2026-12-22. Site pages were added in 23 |
| 20 | Privacy, CSP, safe rendering, dependencies and resource review | Audit done 2026-12-22. Open: headers on the production host |
| 21 | SEO/AEO, metadata, canonical URLs, sitemap parity and indexability | Audit done 2026-12-22. Open: Rich Results Test, sharing image |
| 22 | Accessibility, real devices, performance and regression sign-off | Audit done 2026-12-22. Open: Windows contrast theme |
| 23 | Cloudflare preview and production release, CI, DNS, caching, rollback | Preview live since 2026-12-22. Production needs separate authorization |
| 24 | Analytics, Search Console, indexing and monitoring | After production |
| 25 | AdSense, consent, ad placement and performance | Requirements researched, ADR-012 accepted. Waits for production and founder decisions |
| 26 | Search data, content iteration and expansion | Started early: research and seven new tools done by 2026-12-23. Ongoing |

## Catalogue and original acceptance notes

| # | Prompt | Tool | Scope from original roadmap | Effort |
|---|---|---|---|---|
| 01 | 11 | JSON Minifier | Validate syntax. remove insignificant whitespace. preserve tokens, order and duplicate keys. test large integers, escapes, invalid input and UTF-8 byte counts. | M |
| 02 | 13 | JSON Formatter | Token-aware indentation, spaces/tabs. preserve literals and order. round-trip and whitespace tests. | M |
| 03 | 13A | JSON Validator | Syntax errors with line/column. duplicate-key warnings separate from syntax failure. nested and malformed cases. | M |
| 04 | 13C | JSON Viewer | Collapsible tree, search, paths, expand/collapse. escape rendering, depth and large-tree limits. | M |
| 05 | 13D | JSON Repair | Conservative repair of common malformed syntax. explicit preview, confirm and undo. never silently invent values. | H |
| 06 | 13C | JSON Diff | Structural comparison, additions/removals/changes. explicit array strategy and numeric semantics. cap large comparisons. | H |
| 07 | 13B | JSON to CSV | Flatten/column mapping, delimiters, headers, null/array rules. spreadsheet formula-injection mitigation option. | M |
| 08 | 13B | JSON to XML | Root name, attributes/arrays mapping, XML name validation, escaping. disclose non-round-trip mappings. | M |
| 09 | 13B | JSON to YAML | Scalar types, strings, formatting and mapping. precision and duplicate-key policy. test parser round-trips. | M |
| 10 | 13D | JSON to TypeScript | Infer interfaces, nested types, arrays/unions and optional fields. validate generated TypeScript. inference is not a schema guarantee. | H |
| 11 | 13A | JSON Escape | Produce valid JSON string representation. controls, Unicode and backslashes. define inclusion of surrounding quotes. | L |
| 12 | 13A | JSON Unescape | Validate and decode JSON string escapes. reject malformed escapes. explicit input format. | L |
| 13 | 14 | XML Formatter | Namespaces, attributes, comments, CDATA and mixed content. avoid whitespace changes in text nodes. | M |
| 14 | 14 | XML Minifier | Remove only proven insignificant whitespace. preserve xml:space, mixed content and meaningful text. conservative defaults. | H |
| 15 | 14 | XML Validator | Well-formedness and diagnostic locations. safe parsing. no external entity retrieval. XSD not in initial scope. | M |
| 16 | 14 | XML to JSON | Explicit rules for attributes, namespaces, mixed content and repeated nodes. mapping limitations. | M |
| 17 | 14 | SQL Formatter | Dialect-aware formatting. MySQL, PostgreSQL and supported standard SQL first. strings/comments preserved. | M |
| 18 | 14 | SQL Minifier | Token-aware spacing and optional safe comment handling. preserve optimizer hints, delimiters and semantics. | M |
| 19 | 15 | Base64 Encoder | UTF-8 text and binary files. standard/Base64URL alphabet and padding options. round-trip tests. | L |
| 20 | 15 | Base64 Decoder | Strict alphabet/padding validation. UTF-8 decode errors, binary download. size limits. | L |
| 21 | 15 | URL Encoder | URI versus component encoding. explicit form encoding if offered. reserved characters and Unicode. | L |
| 22 | 15 | URL Decoder | Percent decoding. plus-as-space only in form mode. malformed sequences handled clearly. | L |
| 23 | 15 | JWT Decoder | Decode header/payload and show claims/expiry. Base64URL validation. no signature verification claim. never log tokens. | M |
| 24 | 16 | HTML Formatter | Parser-aware indentation, sensitive whitespace, pre/script/style handling. output as inert text. | M |
| 25 | 16 | HTML Minifier | Conservative whitespace/comment reduction. preserve semantics and special comments. no executing markup. | H |
| 26 | 16 | HTML Entity Encoder | Named/numeric entities. explicit context. Unicode tests. avoid double-encoding surprises. | L |
| 27 | 16 | HTML Entity Decoder | Decode entities as text, never insert into executable DOM. test malformed and ambiguous references. | L |
| 28 | 16 | CSS Formatter | Parser/AST-aware indentation. preserve cascade, declaration order and custom property semantics. | M |
| 29 | 16 | CSS Minifier | Parser-based reduction. preserve token boundaries, custom properties and calc() behavior. | M |
| 30 | 17 | UUID Generator | UUID v4 via Web Crypto. optional v7 only with tested library. bulk copy/download, version and variant tests. | L |
| 31 | 17 | Password Generator | Cryptographic randomness, unbiased selection, length/charset options, no default persistence or analytics. | L |
| 32 | 17 | Random String Generator | Secure random bytes, custom alphabets, unbiased mapping, limits and bulk output. | L |
| 33 | 17 | Case Converter | Upper/lower/title/camel/snake/kebab. define Unicode, acronyms and whitespace behavior. | L |
| 34 | 17 | Word Counter | Word, character, line and sentence counts. define counting rules and reading-time estimate. | L |
| 35 | 17 | Text Diff | Line/character diff, additions/deletions, side-by-side view. escape displayed text, cap large inputs. | M |
| 36 | 18 | YAML Formatter | Preserve comments, anchors and scalar meaning where supported. test multi-document inputs. | M |
| 37 | 18 | YAML to JSON | Safe parsing, alias limits, non-string keys and unsupported types. precision and error policy. | M |
| 38 | 18 | Regex Tester | Live matching, flags, captures, replacements, zero-length matches. terminate worker on timeout. never evaluate untrusted code. | H |
| 39 | 18 | Unix Timestamp Converter | Seconds/milliseconds, timezone and date parsing. UTC/local display, DST, invalid values and bounds. | M |
| 40 | 18 | Cron Expression Parser | Explicit dialect (e.g., five-field first), validation, next executions, timezone/DST behavior. explain unsupported syntax. | M |

## Next milestone

Prompt 14 and everything up to 22 are built. See "Current state" in TASKS.md.
