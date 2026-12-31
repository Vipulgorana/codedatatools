# Tools — Catalogue, Templates and Specifications

Authoritative for: tool templates, the provisional catalogue, per-tool technical notes, the JSON Minifier reference specification and the process for adding tools. Registry types: ARCHITECTURE.md §4. Content standard: AEO.md.

## 1. Rules for every tool
1. Engine is pure TypeScript in `src/engines/<id>/` with unit tests (AGENTS R7).
2. Behaviour claims in docs are covered by tests (AEO.md §3).
3. No user content leaves the browser, enters a URL or is persisted (SECURITY.md).
4. Any library used must run in a Web Worker if the tool can receive large input (note: **`DOMParser` is not available in Web Workers**, which matters for XML/HTML tools).
5. Limits (`softBytes`, `hardBytes`, `timeoutMs`) are set from benchmarks and recorded in the registry; no guessed limits.
6. Dependencies listed below are **candidates to evaluate** at the tool's task, not approvals (AGENTS R3).

## 2. Templates

Introduce a template only when at least two real tools need it.

| Template | Phase | Tools | Description |
|---|---|---|---|
| `transform` | 1 | Formatters, minifiers, validators, converters, encoders/decoders, escape, case converter, JWT decoder (structured output panels) | One input editor → one output editor (or report), options panel, status bar, stale-output rule, worker runner |
| `generate` | 1 (wave 1) | UUID, Password, Random String | Options form → generated list output; no input editor; Regenerate; copy all/one |
| `compare` | 2 | JSON Diff, Text Diff, JSON Schema Validator | Two inputs → diff view (side-by-side ≥lg, unified <lg) or a list of errors. `inputNames` in the registry names the inputs when they are not two versions of one text |
| `form-convert` | 2 | Unix Timestamp, Cron Parser, Number Base Converter | Small labelled inputs → structured result table; live as you type |
| `regex` | 2 (specialized) | Regex Tester | Pattern + flags + test text + match list; worker with hard timeout |
| `stats` | 2 | Word Counter | Single input → metrics panel (may be a `transform` variant; decide when built) |
| `tree` | 3 (specialized) | JSON Viewer, XML Viewer | Shared `TreeWorkspace.tsx` (ADR-054): packed tree from the engine, WAI-ARIA tree, rows drawn 500 at a time |
| `image` | 26 | Image Converter, Compressor, Resizer (`ImageBatchWorkspace.tsx`), Color Picker, Images to PDF; Compress PDF, PDF to JPG, Protect, Unlock, Watermark, Rotate and Flatten PDF, Add Page Numbers to PDF, PDF Pages per Sheet, Extract Images from PDF, PDF to Text (`PdfBatchWorkspace.tsx`), Edit PDF Metadata, Merge PDF, Split PDF, Organize PDF; Crop, Sign and Redact PDF (`PdfEditorShell.tsx` with `BoxStage.tsx`). The PDF, video, GIF and audio tools share the card `FileStudio.tsx` (ADR-113) | Files in, files or colors out; settings apply at once, no start button; several files, one ZIP (ADR-062, ADR-079) |

Validators use `transform` with output mode `report` (no output editor; diagnostics list + "valid" badge).

**Adding a template:** new `TemplateId`, renderer under `islands/templates/`, controller reuse; existing templates and tools must not change. Document it here.

## 3. Provisional catalogue

Complexity: **S** ≤2 dev-days incl. tests+docs, **M** 3–5, **L** 6–10 (estimates assume the foundation exists; see final report for assumptions). All are built except HTML Minifier (ADR-042). "Candidate" dependencies below are the original ideas; DECISIONS.md records what was chosen.

### JSON (`/json-tools`)
| Tool | Template | Cx | Engine / candidate deps | Correctness & security notes |
|---|---|---|---|---|
| JSON Minifier | transform | (ref) | in-house scanner (§5) | Reference implementation |
| JSON Formatter | transform | S | same scanner, emits indentation | Lossless: preserve numbers/escapes; options indent 2/4/tab |
| JSON Validator | transform(report) | S | same scanner | Scanner is fail-fast: reports the first error only (stated in docs); multi-error recovery is a later enhancement |
| JSON Schema Validator | compare | L | in-house interpreter (ADR-056) | Drafts 4 to 2020-12; no code generation (CSP) and no download of other schemas; always in a worker because of patterns |
| JSON Schema Generator | transform | M | in-house (ADR-060) | Draft from one or more samples; 2020-12 or draft 7; the sample always passes; warns where the sample says too little |
| JSON Escape | transform | S | in-house | Define: text → JSON string literal content; document quoting option |
| JSON Unescape | transform | S | in-house | Inverse; invalid escapes → diagnostics |
| JSON Viewer | transform(tree) | M | scanner → lossless token tree | Tree must show raw number text; large docs need virtualisation |
| JSON Visualizer | transform | M | in-house layout (ADR-097) | Boxes by level, 400 at most; rows with a box are buttons; numbers keep their digits |
| JSON to CSV | transform | M | in-house flattener; RFC 4180 output | Nested objects/arrays flattening rules must be documented; CSV-injection warning (`=`, `+`, `-`, `@` prefixes) on download |
| CSV to JSON | transform | M | in-house RFC 4180 parser (ADR-049) | Type detection must not change values: leading zeros and long numbers stay strings |
| JSON to YAML | transform | M | `yaml` (candidate) | Big ints/precision through parse; YAML 1.2 output; quoting of `no`/`yes`-like strings |
| JSON to XML | transform | M | in-house serializer | No standard mapping — document conventions (arrays, invalid XML names, attributes) |
| JSON to TypeScript | transform | L | in-house inference | Union/optional inference, naming, reserved words; high docs effort |
| JSONPath Tester | transform | M | in-house (ADR-078) | RFC 9535, whole official test suite; always in a worker because of patterns; numbers keep their digits |
| JSON to C#, JSON to Java, JSON to Python, JSON to Go, JSON to Kotlin, JSON to Dart | transform | M | in-house (ADR-081) | One model of the sample in `src/engines/json-types`, one writer per language; keys that are IDs or dates become a map |
| JSON to Rust, XML to CSV, XML to Excel, Excel to XML, CSV Splitter, Excel Splitter, Mock Data Generator | transform | M | in-house (ADR-108) | Splitters give a ZIP; XML takes the longest repeating element as rows; mock records repeat with the same seed |
| Add Border to Image, Transparent Background Maker, Meme Maker, ZIP File Maker | image, form-convert | S | in-house (ADR-109) | One plain color only; own pictures only; ZIP up to 500 files and 200 MB |
| Extract Audio from Video, Mute Video, Trim Video, Resize Video, Compress Video | form-convert | M | in-house (ADR-110) | Video is recorded again at playing speed; MP4 or WebM by browser; 500 MB (audio 300 MB) |
| TOML to JSON, JSON to TOML | transform | M | in-house (ADR-081) | TOML 1.1 reader, whole official test collection; the writer uses only TOML 1.0 |
| JWT Encoder | transform | S | in-house HMAC | HS256, HS384, HS512 only; secret is a text setting, so it is never stored |
| Bcrypt Generator | generate | M | in-house (ADR-081) | Always in a worker, cost 4 to 15; Blowfish constants are calculated from pi |
| JSON to Excel | transform | S | in-house (ADR-084) | JSON to CSV then the XLSX writer; texts stay texts |
| CSV to SQL Converter, CSV to Markdown Table | transform | S | in-house (ADR-084) | Own writers over the CSV reader |
| HTML to Markdown Converter | transform | S | in-house (ADR-084) | Own tolerant reader, never touches the DOM |
| Morse Code Translator | transform | S | in-house (ADR-084) | Tone made with Web Audio |
| Discord Timestamp Generator, Roman Numeral Converter, Data Size Converter | form-convert | S | in-house (ADR-084) | Discord has its own island |
| Color Contrast Checker, ASCII Table, HTTP Status Codes, CSS Gradient Generator | form-convert | S | in-house (ADR-084) | Reference tables are searched in the browser |
| Random Number Generator | form-convert | S | in-house | Web Crypto with rejection sampling; 1 to 1,000 numbers |
| Age Calculator, Date Calculator | form-convert | S | in-house | Calendar days without time zones; month ends are clamped |
| Aspect Ratio Calculator, Hex and Binary Calculator | form-convert | S | in-house | BigInt expression reader with C precedence |
| Time Zone Converter | form-convert | S | in-house | Zone rules from `Intl`; skipped and repeated times are reported |
| Fancy Text Generator, Text Repeater, Caesar Cipher and ROT13 | form-convert | S | in-house | Unicode look-alike letters; repeats capped at 1,000,000 characters |
| Keyboard Tester, Color Palette Generator | form-convert | S | in-house | Own islands; swatches are SVG because the policy forbids inline styles |
| Password Strength Checker | form-convert | S | in-house | Estimate from length, character kinds and visible patterns; no analytics |
| Barcode Generator, QR Code Scanner | form-convert | M | in-house writer; jsQR (ADR-087) | Output checked with a separate decoder; the scanner reads pictures only |
| CSV Viewer, Base64 to PDF | form-convert | S | in-house | Reuses the CSV reader |
| Text to PDF, Markdown to PDF | form-convert | S | pdf-lib; browser print | Built-in PDF fonts are Latin only; Markdown prints any script |
| HEIC to JPG | image | M | heic-to (ADR-089) | LGPL-3.0 note on the page |
| Signature, Passport Photo and Collage Maker | image | S | browser canvas | Reuse the signature pad, crop frame and image list |
| Video to GIF, GIF Compressor, Audio Cutter | image, form-convert | M | browser media features (ADR-090) | WAV output only |
| UUID and ULID Decoder, JSONL Viewer | form-convert | S | in-house | The UUID guide embeds the UUID reader |
| Lottie Viewer | form-convert | M | lottie-web, light SVG build (ADR-106) | Listed under Images and JSON; nothing in the file runs or loads; hint in JSON Viewer and JSON Formatter |
| Mermaid Editor | form-convert | M | mermaid (ADR-091) | Inline styles allowed on this page only |
| PX to REM Converter | form-convert | S | in-house | One size or a list; own root size |
| Invisible Character, Invisible Character Detector | generate, transform | S | in-house | Joiners in emoji and in scripts that need them stay |
| JSON Diff | compare | L | in-house structural diff | Semantics for duplicate keys, number equality (`1.0` vs `1`), array diff strategy |
| JSON Repair | transform | L | `jsonrepair` (candidate) or in-house | Heuristic: must show exactly what was changed; never claim "fixed" silently |

### CSV and Excel (`/csv-tools`)
CSV to JSON and JSON to CSV are listed here too.
| Tool | Template | Cx | Engine | Notes |
|---|---|---|---|---|
| CSV to Excel | transform | M | in-house writer (ADR-078) | Values that would lose digits, and whole numbers of 12 or more digits, stay text; ISO dates only; formulas are written as text |
| Excel to CSV | transform | M | in-house reader (ADR-078) | One sheet at a time; stored values, dates as ISO 8601; no .xls, no passwords |

### Charts (`/chart-tools`)
All drawings are in-house SVG (ADR-095, ADR-096). Each picture has its values as text beside it.
| Tool | Template | Cx | Engine | Notes |
|---|---|---|---|---|
| Chart Maker | transform | L | `chart-shared` | Columns, bars, line, area, pie, scatter; CSV, TSV, JSON, .xlsx; the only chart tool in "Open in" |
| Pie Chart Maker | transform | S | `chart-shared` | Shares by the largest remainder add up to 100; eight slices at most, the rest is "Other" |
| Bar Graph Maker | transform | S | `chart-shared` | Always from zero; 200 rows at most |
| Line Graph Maker | transform | S | `chart-shared` | Time axis for ISO dates only; long series keep their extremes |
| Venn Diagram Maker | generate | M | `venn-diagram` | Two or three circles of one size; lists or numbers |
| Word Cloud Generator | transform | M | `word-cloud` | Same text, same picture; words found with `Intl.Segmenter` |

### XML (`/xml-tools`)
Shared requirement: a worker-compatible XML parser (candidates: `saxes`, `fast-xml-parser`) because `DOMParser` is unavailable in workers. Validator = **well-formedness only** (no DTD/XSD validation) — must be stated. Entity-expansion (billion laughs) limits and no external entity/DTD fetching must be tested (SECURITY.md §3).
| Tool | Template | Cx |
|---|---|---|
| XML Formatter | transform | M |
| XML Minifier | transform | M (preserve `xml:space="preserve"`, CDATA, mixed content) |
| XML Validator | transform(report) | M |
| XML to JSON | transform | M (document mapping conventions; same as JSON to XML inverse where possible) |
| XML Viewer | tree | M (ADR-054; every copied XPath must select exactly its node) |

### SQL (`/sql-tools`)
| SQL Formatter | transform | M | `sql-formatter` (candidate) | Dialect selector; unknown syntax must not silently corrupt |
| SQL Minifier | transform | M | tokenizer (from same lib if exposed, else in-house) | Preserve string literals, quoted identifiers; comment removal rules (`--` needs newline, `/*+ hints */`) |

### Encoding (`/encoding-tools`) (see ADR-016, ADR-051)
| Base64 Encoder | transform | S | platform APIs | UTF-8 text vs file bytes; standard vs URL-safe (RFC 4648); line wrapping option |
| Base64 Decoder | transform | S | platform | Invalid chars/padding diagnostics; binary output → download, not render |
| URL Encoder | transform | S | platform | Component vs full-URL mode explained (RFC 3986) |
| URL Decoder | transform | S | platform | Malformed `%` sequences → diagnostic, not throw |
| JWT Decoder | transform(panels) | S | in-house base64url + JSON | **Decode only, no signature verification** — prominent notice; `exp/iat/nbf` shown as dates; warn `alg: none`; never send token anywhere |
| Image to Base64 | transform | M | in-house (ADR-051) | Type from the bytes; preview in `<img>` only |
| Base64 to Image | transform (own output panel) | M | in-house (ADR-051) | SVG through a `data:` address; no preview above 50 million pixels |
| Binary Translator | transform | S | in-house (ADR-051) | UTF-8, not one character per byte; error positions |
| Hex to Text | transform | S | in-house (ADR-051) | Accepts `0x`, `\x`, colons, commas and spaces |

### HTML (`/html-tools`), of which 1 is a draft
| HTML Formatter | transform | M | Prettier standalone HTML plugin (candidate; heavy → lazy) | Output never rendered as HTML (SECURITY.md) |
| HTML Viewer | transform (own preview panel) | M | in-house (ADR-050) | Static preview in a locked frame; no scripts and no remote files |
| Markdown Viewer | transform (Preview and HTML views) | L | in-house (ADR-055) | CommonMark and GFM rules; preview without parsing HTML; no remote images |
| SVG Viewer | transform (Drawing and SVG views) | M | in-house (ADR-057) | Drawn only in an `<img>`; warns about scripts, linked files and a missing `viewBox` or namespace |
| SVG to PNG | transform (own export) | M | in-house + browser canvas (ADR-058) | Width, height or scale; transparent or filled background; 8,192 px per side, 16,777,216 px in total |
| HTML Minifier | transform | L | candidates are Node-oriented/large — evaluate; may defer | Whitespace semantics (`pre`, inline elements) — correctness risk |
| HTML Entity Encoder | transform | S | in-house | Named vs numeric options |
| HTML Entity Decoder | transform | S | in-house entity table (no `innerHTML` decoding) | Full HTML5 named-entity table adds size (~2k entries) |

### CSS (`/css-tools`)
| CSS Formatter | transform | M | Prettier standalone CSS (candidate) | |
| CSS Minifier | transform | M | `csso` or Lightning CSS WASM (candidates) | Must not change cascade semantics; document what is removed |
| Color Converter | form-convert | S | in-house (ADR-059) | HEX, RGB, HSL, OKLCH with alpha; WCAG 2 contrast ratio; colors outside sRGB lose chroma, with a note |

### Images (`/image-tools`)
| Image Converter | image | M | browser canvas (ADR-062) | JPEG, PNG, WebP out; transparency, animation and metadata losses stated |
| Image Compressor | image | M | browser canvas; in-house palette PNG in a worker | Quality search for a size limit, with an optional smallest size (`fitToRange`); returns a larger file only to reach that smallest size |
| Image Resizer | image | M | browser canvas | Halves large images step by step; fit, crop or stretch |
| Image Color Picker | image | S | in-house, shared with Color Converter | Area average; works from the keyboard; main colors |
| Crop Image | image | S | browser canvas, `BoxStage` | Free or fixed shape, exact pixels |
| Blur Image | image | S | in-house | Blur, large squares or black box; the pixels are replaced |
| Image Metadata Remover | image | M | in-house | EXIF, GPS, XMP, IPTC and text parts; picture data copied byte for byte |
| Merge Images | image | S | browser canvas | Column, row or grid, matched sizes, gap |
| Split Image | image | S | browser canvas | Grid of up to 100 pieces, every pixel once |
| GIF Maker | image | M | in-house GIF writer in a worker | 256 colors per frame |
| Rotate Image | image | S | browser canvas | Any angle, straight cut without empty corners, mirror |
| Black and White Image | image | S | browser canvas | Gray, pure black and white with a threshold found by itself, sepia, inverted |
| Watermark Image | image | S | browser canvas | Text in a corner, the center or repeated; size follows each image |
| Round Image Corners | image | S | browser canvas | Rounded, circle or oval with a transparent outside |
| PNG to ICO | image | S | in-house ICO writer | Several sizes in one file; bitmaps up to 128 px, PNG for 256 px |
| Change Image DPI | image | S | in-house | Changes JFIF, EXIF and pHYs only; pixels stay byte for byte |
| Images to PDF | image | M | in-house PDF writer (ADR-063) | JPEG data unchanged where possible; page size, margin, order |

### PDF (`/pdf-tools`)
| Merge PDF | image | L | `@cantoo/pdf-lib`, PDF.js (ADR-079) | Order, page ranges, one bookmark per file; keeps links, forms, layers, attachments |
| Split PDF | image | M | same | Picked pages, ranges, every few pages, single pages |
| Organize PDF | image | L | same | Page grid: move, turn, duplicate, delete, undo; several files |
| Compress PDF | image | L | same, browser canvas for images | Levels or a size limit; pages as pictures only as a last resort |
| PDF to JPG | image | M | PDF.js, browser canvas | JPEG, PNG, WebP; 96, 150, 300 dpi; page ranges |
| Protect PDF | image | M | `@cantoo/pdf-lib` | AES-256 or AES-128; permissions stated as requests |
| Unlock PDF | image | S | `@cantoo/pdf-lib` | Needs the password; never guesses |
| Add Page Numbers to PDF | image | M | same | Eight positions, five styles, page ranges, first number; upright on turned pages |
| Watermark PDF | image | M | same, browser canvas for other scripts | Text only; diagonal, straight, repeated |
| Rotate PDF | image | S | same | All, odd, even, wide, tall or listed pages |
| Flatten PDF | image | M | same | Form fields, comments or both become page content; links stay |
| PDF Pages per Sheet | image | M | same | 2 to 16 pages on A4, Letter or A3; booklet order |
| Edit PDF Metadata | image | M | same | Shows, changes and removes details; XMP always goes |
| Extract Images from PDF | image | L | same, PDF.js for rare image kinds | JPEG unchanged, others PNG; tiny images left out |
| PDF to Text | image | M | PDF.js | Running text or columns; no OCR |
| Crop PDF | image | M | same as Rotate PDF | Frame, margins in mm, white edges found by itself; hides, does not delete |
| Sign PDF | image | L | same | Drawn or photographed signature, text, date; no certificate |
| Redact PDF | image | L | same, PDF.js to draw | Pages with a box become pictures; search covers a text everywhere |

Images to PDF is a second member of this category.

### Video Tools (`/video-tools`)
Compress Video, Trim Video, Resize Video, Mute Video, Extract Audio from Video and Audio Cutter (ADR-110, ADR-114). Video to GIF is a second member of this category.

### Generators (`/generator-tools`)
| UUID Generator | generate | S | `crypto.randomUUID` (v4); in-house v7 (RFC 9562) | Bulk count limit; v7 monotonicity within a batch |
| Password Generator | generate | S | `crypto.getRandomValues` + rejection sampling | No modulo bias; entropy shown as computed bits; never `Math.random`; nothing stored |
| Random String Generator | generate | S | shared with Password | Character set options |
| QR Code Generator | generate | M | in-house (ADR-078) | Link, text, Wi-Fi or contact; PNG and SVG; warns about colors and margins that phones fail on |
| Lorem Ipsum Generator | generate | S | in-house | Paragraphs, sentences or words; optional `<p>` tags; words of the traditional passage only |

### Text (`/text-tools`)
| Case Converter | transform | S | in-house | Unicode-aware (`toLocaleUpperCase` locale choice documented) |
| Word Counter | stats | S | `Intl.Segmenter` | Define "word" per Segmenter; counts for chars (graphemes), bytes, lines |
| Text Diff | compare | M | `diff` (jsdiff, candidate) | Myers diff cost on large inputs → worker + limits |
| Remove Duplicate Lines | transform | S | in-house | Keep first, last, single or repeated lines; sort, trim, ignore case, empty lines; one page for all options |

### YAML (`/yaml-tools`)
| YAML Formatter | transform | M | `yaml` (candidate) | Comment preservation, YAML 1.1 vs 1.2 booleans, alias-expansion limits |
| YAML Validator | transform (report) | S | in-house, shared parser with `customTags` | Verdict with position; warns about repeated keys and YAML 1.1 readings; accepts custom tags |
| YAML to JSON | transform | M | `yaml` | Multi-document handling; non-string keys; big ints; anchors/aliases bomb limit |

### Developer utilities (`/developer-tools`)
| Regex Tester | regex | M–L | platform `RegExp` in worker | **JavaScript flavour only** (state it); catastrophic backtracking → hard timeout + terminate; `v`/`u` flags support depends on browser |
| Unix Timestamp Converter | form-convert | S–M | `Intl` | Seconds vs milliseconds detection rule stated; time zones via `Intl.DateTimeFormat`; 2038/negative values |
| Cron Expression Parser | form-convert | M | candidate library or in-house | Dialect (5-field POSIX vs 6/7-field Quartz) must be explicit; next-run times in user TZ |
| Hash Generator | transform | M | in-house MD5, SHA-1, SHA-2 (ADR-049) | Checksums only; MD5 and SHA-1 carry a warning; files are hashed as raw bytes |
| Subnet Calculator | form-convert | S | in-house, `BigInt` addresses | IPv4 and IPv6; /31 per RFC 3021; divides into equal parts only |
| cURL Converter | transform | M | in-house (ADR-078) | fetch, requests, PHP, Go, C#; options that are left out are named; nothing is sent |
| Chmod Calculator | form-convert | S | in-house | Octal, letters, `u=rwx,go=rx`; relative modes are refused |
| Number Base Converter | form-convert | S | in-house, `BigInt` fractions | Bases 2 to 36 without rounding; a fraction that never ends is cut and marked; two's complement at a fixed width |

### Deferral recommendations (historical; outcome: only HTML Minifier is deferred, ADR-042)
| Tool | Recommendation | Reason | Consequence if accepted |
|---|---|---|---|
| JSON Repair | Defer until after launch | Heuristic output can silently change meaning; needs a change-report UI and large fixture set | 39 tools; JSON category 11 |
| HTML Minifier | Defer unless a browser-compatible library passes evaluation | Whitespace semantics are context-dependent; candidate libraries are Node-oriented/large | 38 tools |
| JSON to TypeScript | Defer to Wave 3 end (keep in catalogue) | Highest design effort (inference rules) for one tool; mature generators exist (e.g. quicktype) but are large | Later delivery only |
| Encoder/decoder pairs | Keep separate (ADR-016 default) until research | Distinct intent is plausible (decode errors vs encode options) but unverified; risk of near-duplicate pages mitigated by distinct docs | Possible later merge with 301s |
Not recommended for deferral: XML tools (needed for category; risk handled by parser evaluation), Regex Tester (demand unverified like all tools, but risk is well-contained by worker timeout).

### Recommended waves (historical; all built except HTML Minifier)
*Note: the governing order is the founder's prompt sequence (TASKS.md, Prompts 13–18, grouped by category). The waves below are a risk-ordered recommendation only (see TASKS.md AUD-02 note); "Wave" labels do not override prompt order.*
- **Wave 0 (reference):** JSON Minifier.
- **Wave 1 (reuse, low dependency risk):** JSON Formatter, JSON Validator, JSON Escape, JSON Unescape, Base64 Encoder/Decoder, URL Encoder/Decoder, JWT Decoder, UUID, Password, Random String, Case Converter, Word Counter. Introduces `generate` template.
- **Wave 2:** JSON to CSV/YAML, YAML Formatter, YAML to JSON, SQL Formatter/Minifier, CSS Formatter/Minifier, HTML Entity tools, Unix Timestamp, Cron. Introduces `form-convert`.
- **Wave 3 (high complexity):** JSON Viewer, JSON Diff, Text Diff, Regex Tester, JSON to TypeScript, JSON to XML, XML ×4, HTML Formatter, JSON Repair, HTML Minifier.

## 4. Adding a tool (process)
1. Registry file `src/registry/tools/<id>.ts` with `status: 'draft'`.
2. Engine + unit tests (+ property tests where an invariant exists).
3. Pick an existing template; if none fits, see §2 rule.
4. Content entry `src/content/tools/<id>.md` per AEO.md (examples as input only; outputs computed).
5. Benchmark → set `limits`.
6. Publication checklist (below) → `status: 'published'`, add to a category `taskGroup`.

### Publication checklist
- [ ] Engine tests pass, including malformed-input cases; property tests where applicable.
- [ ] Distinct search intent vs. existing tools (no near-duplicate pages).
- [ ] Docs complete per AEO.md, technically reviewed, examples computed by engine.
- [ ] Unique SEO title/description; JSON-LD valid; in sitemap via registry.
- [ ] E2E: happy path, invalid input, empty, copy/download, mobile tabs, keyboard-only.
- [ ] axe: 0 serious/critical; manual keyboard + screen-reader spot check.
- [ ] Performance budget for the page met (TESTING.md §6).
- [ ] Limits benchmarked and recorded.

### Reusable Definition of Done for subsequent tools (Prompt 13+)
Before flipping any additional tool from `draft` to `published`, all of the following must hold:
1. **Engine & worker:** Pure engine module (`src/engines/<id>/index.ts`) + 3-line worker (`worker.ts`) using `exposeEngine`; deterministic independent fixtures, edge/malformed diagnostics (code + 1-based line + Unicode code-point column + UTF-16 offset), property/invariant tests, and doc-error parity tests pass (`AGENTS R7`, `R15`).
2. **Limits & responsiveness:** Benchmark valid/invalid inputs across configured `workerThresholdBytes`, `softBytes`, and `hardBytes`; verify worker cancellation, timeout, stale-output export blocking, and Reset cleanup (`TOOLS.md §5.5a`).
3. **Workspace & zero-CLS hydration:** Reuse existing template/workspace primitives (`ARCHITECTURE.md §5.6`, no speculative option flags); SSR mount containers must reserve layout height so client hydration stays at `CLS ≤ 0.1` (`ADR-014`).
4. **Content & AEO:** Structured frontmatter and prose follow `docs/AEO.md §2–6`; examples hold inputs only; limits distinguish application-enforced caps from browser memory; `review` metadata records real reviewer + date.
5. **Security & privacy:** Zero unsafe HTML, zero user content in URLs/storage/logs/requests (`AGENTS R8–R9`), strict CSP verified without warnings/violations under Wrangler production headers.
6. **SEO, accessibility & gates:** All `AGENTS.md §3` gates (`check`, `lint`, `test`, `check:registry`, preview + production `build`/`check:seo`, `check:build`, `test:e2e`, `test:e2e:fixtures`, `test:e2e:workspace`, cross-browser E2E + axe light/dark desktop/mobile, and `pnpm audit --prod`) pass without skipped/weakened assertions (`AGENTS R14`).

## 5. JSON Minifier — reference specification

Route `/json-minifier` · template `transform` · category `json-tools` · Stitch screens 7–12.

### 5.1 Functional requirements
| # | Requirement | Detail |
|---|---|---|
| M1 | Paste | Native paste always works in the editor. "Paste" button uses `navigator.clipboard.readText()` when permitted; on denial, show inline hint "Press Ctrl/⌘+V in the editor". Never auto-read clipboard. |
| M2 | Upload | `<input type=file accept=".json,application/json,text/plain">` + drag-and-drop on editor. Read as bytes; decode with `TextDecoder('utf-8', { fatal: true })`. Invalid UTF-8 → error `INPUT_INVALID_UTF8` (byte offset). Leading BOM stripped with info diagnostic. Files above `hardBytes` rejected before reading fully into the editor. |
| M3 | Sample | Loads a sample defined in content; stats computed live. |
| M4 | Clear | Empties input; output cleared; state `empty`; focus returns to input. |
| M5 | Manual process | "Minify JSON" button; shortcut Ctrl/⌘+Enter (documented, `aria-keyshortcuts`). |
| M6 | Auto process | Checkbox, **unchecked on first use**; debounce 300 ms [proposal]; paused above the soft input limit (ADR-036). The worker threshold controls execution mode independently. Only an explicit checkbox change is persisted (`cdt:ws:json-minifier`). |
| M7 | Editors | CodeMirror 6, JSON highlighting, line numbers, wrap toggle (both), output read-only with "Read-only" badge, expand/fullscreen (Esc to exit). |
| M8 | Copy | `navigator.clipboard.writeText(output)`; polite announcement "Copied minified JSON"; disabled when output empty or stale. |
| M9 | Download | Blob `application/json`, filename `<uploaded-name>.min.json` or `minified.json`; disabled when empty/stale. |
| M10 | Stats | `Input: X B`, `Output: Y B`, `Saved: Z B (p %)` — UTF-8 bytes of editor text (see 5.4); `p` one decimal; shown only for valid output. Units [P]: exact bytes with thousands separators below 1 MB; above that `MB` (1 MB = 1,000,000 bytes, ADR-120) with the exact byte count in an accessible description. |
| M11 | Validation feedback | Badge (Waiting for input / Valid JSON / Invalid JSON (1 error)), error banner with message, Jump-to-location, and fix action for trailing comma (applied only on click, undoable). Duplicate-key **warning** (output still produced). |
| M12 | Staleness | ARCHITECTURE.md §5.2 invariant. |
| M13 | Large input | Worker above benchmarked threshold (ADR-010); determinate progress; Cancel. |
| M14 | Mobile | Input/Output tabs (WAI-ARIA tabs); switch to Output after explicit Minify success only. |
| M15 | Keyboard | All controls reachable; editor Tab-trap escape documented; palette and shortcuts don't conflict with editor bindings. |
| M16 | Options | See 5.5. |

### 5.2 Engine algorithm (`engines/json-minify`)
Single pass over UTF-16 code units of the input string with an explicit container stack (no recursion → no call-stack overflow on deep nesting).

- **Insignificant whitespace** = exactly U+0020, U+0009, U+000A, U+000D between tokens (RFC 8259 §2). Any other character outside strings (NBSP, U+FEFF after position 0, U+2028, etc.) is an error with the code of the place where it stands. The message names an invisible character with its code point, and a fix takes out all of them outside strings from there on (`src/engines/json-shared/hidden.ts`, all tools on the shared parser).
- **Structural tokens** `{ } [ ] : ,` copied; grammar enforced via stack + expected-token state (value, key, colon, comma-or-close).
- **Strings** copied **verbatim** including original escape sequences. Validated: escapes limited to `\" \\ \/ \b \f \n \r \t \uXXXX` (4 hex digits); unescaped U+0000–U+001F → `JSON_CONTROL_CHARACTER_IN_STRING`; unterminated → `JSON_UNTERMINATED_STRING`. Whitespace inside strings is untouched.
- **Unpaired UTF-16 surrogates in raw text** (possible from paste) cannot be encoded as UTF-8 → `INPUT_INVALID_UNICODE` (RFC 8259 §8.1 requires UTF-8). `\uD800`-style escape sequences are syntactically valid JSON and are preserved verbatim (interoperability caveat noted in docs).
- **Numbers** validated against `-?(0|[1-9][0-9]*)(\.[0-9]+)?([eE][+-]?[0-9]+)?` and copied verbatim — no conversion, so `12345678901234567890`, `1.0`, `1e400`, `-0` are preserved.
- **Literals** `true`, `false`, `null` exact, case-sensitive.
- **Document**: exactly one JSON value (any type at top level, per RFC 8259); surrounding whitespace allowed; extra content → `JSON_TRAILING_CONTENT`. Empty/whitespace-only input → state `empty` (not an error).
- **JSON Lines / NDJSON (one value per line) is accepted** (2026-12-24, `src/engines/json-shared/lines.ts`) if the first line with content is a complete object or array and the next one starts another. Each record is minified and keeps its line. Notice `JSON_LINES`. Errors name the record. The same holds for JSON Formatter, JSON Validator, JSON Viewer, JSON to CSV, JSON to YAML and JSON to TypeScript; the last four read the records as one array. Other repeated values still fail with `JSON_TRAILING_CONTENT`.
- **Duplicate keys** are copied (order preserved). Warning `JSON_DUPLICATE_KEY` when two members of the same object have equal **decoded** names (`"a"` and `"a"` are duplicates). RFC 8259 §4: names SHOULD be unique; behaviour of receivers is unpredictable.
- **Errors** are fail-fast (first error only) with code, message (what/where/how), `line`, `column`, `offset`.
- **Output** built in chunks (array join or incremental string) to avoid quadratic concatenation; benchmark both.

Error codes (initial): `JSON_UNEXPECTED_CHARACTER`, `JSON_UNEXPECTED_END`, `JSON_TRAILING_COMMA` (fix available), `JSON_MISSING_COMMA`, `JSON_MISSING_COLON`, `JSON_EXPECTED_KEY` (incl. single-quoted/unquoted keys), `JSON_INVALID_NUMBER` (leading zeros, `+1`, `.5`, `NaN`, `Infinity`), `JSON_INVALID_ESCAPE`, `JSON_CONTROL_CHARACTER_IN_STRING`, `JSON_UNTERMINATED_STRING`, `JSON_COMMENT_NOT_ALLOWED` (detect `//`, `/*` specifically for a helpful message), `JSON_TRAILING_CONTENT`, `INPUT_INVALID_UTF8`, `INPUT_INVALID_UNICODE`, `INPUT_TOO_LARGE`.

### 5.3 Positions
- `offset`: UTF-16 index into the editor document (CodeMirror coordinates).
- `line`: 1-based; line breaks are `\n`, `\r\n` or `\r`.
- `column`: 1-based count of Unicode **code points** from line start (what users count). Documented in the tool's docs. Tested with astral characters (emoji).

### 5.4 Byte counting
- Bytes = UTF-8 length of the current editor text, computed from code points (1/2/3/4 bytes) without allocating an encoded copy for large inputs; equality with `new TextEncoder().encode(s).length` is a property test.
- CodeMirror normalises line endings in the document; therefore input bytes reflect editor text, which can differ from an uploaded file's size (CRLF → LF, BOM removed). The docs state this; the upload notice shows original file size separately.
- Example byte counts in docs are computed by tests (AGENTS R6). Retrieved Stitch examples were verified: 75 B → 61 B, 118 B → 100 B, 74 B → 61 B, 182 B → 144 B, 432 B → 338 B.

### 5.5 Approved workspace behavior (D4)

Strict validation is always active. Preserve key order, duplicate members, raw numeric tokens, Unicode and original escapes. The UI offers no escape conversion, sorting or automatic repair. Input wrap starts off, output wrap starts on and both editors show line numbers.

### 5.5a Behavioural contract (interaction)
| Situation | Required behaviour | Test |
|---|---|---|
| Auto on, user types | Debounced run; output updates; never switches mobile tab | unit (controller) + E2E |
| Auto off, input edited after a result | Output marked stale, dimmed, Copy/Download disabled with reason | unit + E2E |
| Manual run while a worker run is active | Previous run terminated; new run starts; only newest result applied | integration (fake runner) + E2E large fixture |
| Cancel | Worker terminated, state `cancelled`. Any retained output is unavailable for copy/download (ADR-036). | E2E |
| Run fails (invalid) | Output cleared, banner with first error, badge "Invalid JSON (1 error)", focus stays in editor; banner announced via `role="alert"` | unit + E2E + manual SR |
| Jump to error | Moves editor selection to `offset`, scrolls into view, focuses editor | E2E |
| Trailing-comma fix | Applied only on button press as a single CodeMirror transaction (one Undo step restores the original); re-runs processing | E2E (press fix, then Ctrl/⌘+Z restores) |
| Copy | Copies exactly the displayed current output; announces result; failure (permission) shows message, no silent fail | E2E (Chromium clipboard permission) |
| Download | File content byte-identical to output; correct filename/MIME | E2E (download event) |
| Empty input | State `empty`, stats `0 B`, no error | unit + E2E |

### 5.6 Limits and performance
- No fixed nesting limit (iterative). Tested to ≥100,000 depth.
- Worker threshold, soft limit (disable auto-process/highlighting), hard limit (refuse): **benchmarked in T2.4** on the TESTING.md §6 device profile; recorded in ADR-010/023 and the registry. Memory note in docs: the browser holds the input string (UTF-16), the editor document and the output simultaneously; very large files can exceed tab memory — the tool reports `INPUT_TOO_LARGE` rather than crashing where detectable.
- No processing-time display unless measured; never fixed strings.

### 5.7 Test matrix (minimum)
- **Conformance:** JSONTestSuite (Nicolas Seriot, MIT) — all `y_*` accepted with output that parses equal (where `JSON.parse` can represent it), all `n_*` rejected; `i_*` cases documented individually.
- **Losslessness:** big ints, `-0`, `1.0`, `1E+2`, exponent case, escape forms (`\/`, `é` vs `é`), duplicate keys, key order, whitespace in strings, top-level scalars.
- **Property (fast-check):** for random valid JSON values serialised with random insignificant whitespace W: `minify(W)` contains no insignificant whitespace; `minify(minify(W)) === minify(W)`; `JSON.parse(minify(W))` deep-equals `JSON.parse(W)` (generators restricted to safe numbers/unique keys for this property); byte counter equals `TextEncoder` length.
- **Malformed:** every error code with exact line/column, including CRLF and astral-plane characters before the error.
- **Unicode:** BOM, invalid UTF-8 file, unpaired surrogates, U+2028/2029 inside strings (valid JSON), NBSP outside strings.
- **Scale:** generated 1 MB / 10 MB / 50 MB inputs (not committed), deep nesting 100k, long single string (10 MB); worker path, progress, cancel, stale output.
- **E2E:** screens 7–12 states reproduced; copy/download disabled when stale; mobile tab behaviour; keyboard-only flow; axe.

### 5.8 References for docs
RFC 8259 (JSON), ECMA-404 (JSON syntax), RFC 3629 (UTF-8). Guides: `/guides/json-minification`, `/guides/fix-invalid-json` (must exist and be published before the minifier links to them).

## 6. Tool specification cards

Each card is the minimum spec required before the tool's implementation prompt starts. Fields: **In** inputs · **Out** outputs · **Opt** options · **How** processing approach / dependency (candidate, AGENTS R3) · **Edge** edge cases · **Err** error behaviour · **Sec** security · **Lim** limits · **Tests** acceptance tests · **Docs** documentation must state. Template per §2. Limits are always "benchmarked; recorded in registry" unless stated. A card may be refined in its prompt; changes are recorded here.

### JSON
**JSON Formatter** (`transform`) — In: JSON text/file. Out: indented JSON. Opt: indent `2` (default) / `4` / `tab` (`inlineOnDesktop: true` directly in desktop `>= 1024px` toolbar, inside `Options` on narrow viewports; no key sorting). How: shared lossless scanner (`src/engines/json-shared/scan.ts`) emitting newlines+indent and `"Duplicate key detected. All occurrences are preserved."` warnings. Edge: empty `{}`/`[]` stay inline; strings/escapes/numbers/duplicate keys untouched; iterative stack capped at `2,500` levels. Err: syntax codes matching Minifier plus `OUTPUT_TOO_LARGE` (`20 MiB` cap enforced pre-allocation). Lim: `10 MiB` hard input, `512 KiB` soft/preview limit, `128 KiB` worker threshold, `30 s` timeout. Sec: text output only. Tests: JSONTestSuite; `minify(format(x)) === minify(x)`; idempotence; exact expected outputs, nesting & expansion limits. Docs: lossless guarantee, indent options, expansion/nesting caps, no sorting. **Added 2026-12-24:** sort keys, at every level.

**JSON Validator** (`transform`/report) — In: JSON. Out: valid badge or first error with location; duplicate-key warnings. Opt: none. How: shared scanner in validate-only mode. Edge: top-level scalars valid; BOM; NDJSON message. Err: first error only (stated). Tests: JSONTestSuite y/n; each error code location. Docs: RFC 8259 strictness (no comments/trailing commas), first-error limitation, what "valid" does not mean (no schema).

**JSON Schema Validator** (`compare`) — In: schema and JSON. Out: every error with path, position in both texts and the rule; for `anyOf`/`oneOf` the reason per option. Opt: version (auto from `$schema`, default 2020-12), check formats (on), auto-validate. How: in-house interpreter over the lossless tree; exact decimals. Edge: misspelled keywords and rules ignored next to `$ref` (warnings), patterns JavaScript cannot read, references to other files (refused with advice), endless references. Lim: `10 MiB` together, `200` levels, `1,000,000` values per document, `200` listed errors, `15 s`. Sec: no request, no generated code, always in a worker. Tests: official JSON Schema Test Suite. Docs: what is not checked.

**JSON Schema Generator** (`transform`) — In: JSON. Out: JSON Schema. Opt: version, required names, formats, `additionalProperties: false`, top-level list as samples. How: all values of one place are merged, then described (ADR-060). Edge: null only, empty lists, mixed types, repeated names, `__proto__`. Err: shared JSON errors. Lim: 5 MiB, 90 levels, 500,000 values. Tests: 1,500 random documents checked against their own schema. Docs: what to change in the draft, then the validator.

**JSON Escape** (`transform`) — In: arbitrary text. Out: JSON string literal body (opt: with surrounding quotes). Opt: wrap in quotes; escape non-ASCII; escape `/`. How: in-house per RFC 8259 §7. Edge: lone surrogates → `\uDXXX` escapes; control chars → `\u00XX` or short forms. Tests: `JSON.parse('"'+out+'"') === input` property (for well-formed Unicode). Docs: difference from Unescape and from JS string escaping.

**JSON Unescape** (`transform`) — In: JSON string literal (with/without quotes). Out: decoded text. How: in-house decoder (no `JSON.parse` dependence needed but may cross-check). Edge: invalid escapes, unpaired surrogate escapes (output warning; may produce lone surrogate → shown with notice). Err: `JSON_INVALID_ESCAPE` with position. Tests: round-trip with Escape. Docs: input expectations.

**JSON Viewer** (`tree`, Wave 3 custom renderer) — In: JSON. Out: collapsible tree (keys, raw value text, types, counts); copy path. How: scanner → lossless token tree; virtualised list for large docs. Edge: duplicate keys shown both; big numbers shown raw. Err: invalid → banner, no tree. Sec: text nodes only. Lim: node count limit benchmarked. Tests: tree for fixtures; keyboard tree navigation (WAI-ARIA tree pattern). Docs: path syntax used for "copy path".

**JSON Repair** (`transform`, deferral recommended) — In: near-JSON. Out: repaired JSON + list of every change (line/col, kind). How: `jsonrepair` candidate or in-house subset (trailing commas, single quotes, unquoted keys, comments, Python `True/None`). Also adds missing commas and brackets, closes cut-off text and removes text around the JSON (ADR-082). Edge: a missing or unknown value → refuse, never make one up. Err: unrepairable → explain. Tests: fixture pairs; output always validates; change list complete. Docs: heuristic nature, list of repairs performed, never for untrusted automated pipelines.

**JSON Diff** (`compare`) — In: two JSON docs. Out: both documents formatted with the differences marked, side by side ≥lg, one column <lg, or a list of paths (ADR-068). Opt: ignore key order (default on for objects); lists by position, by a field or in any order; ignored fields. Export: text report or JSON Patch (ADR-069). How: lossless trees; numbers compared by raw text with optional numeric equality option. Edge: duplicate keys (diff by position + warning), type changes, big numbers. Lim: worker + timeout. Tests: fixture diffs; symmetry properties. Docs: comparison semantics explicitly.

**JSON to CSV** (`transform`) — In: JSON array of objects (or object → single row). Out: CSV (RFC 4180). Opt: delimiter `,`/`;`/tab; header row; flatten nested with dot paths vs JSON-encode nested; line ending. How: in-house. Edge: heterogeneous keys (union, ordered by first appearance), nested arrays, quotes/newlines in values, big numbers (raw text kept). Err: non-array/non-object input → explain expected shape. Sec: CSV injection warning + option to prefix `'` for cells starting `= + - @`. Tests: RFC 4180 fixtures; round-trip via a CSV parser in tests. Docs: flattening rules, injection note.

**CSV to JSON** (`transform`) — In: CSV text or file. Out: JSON array of objects, or of arrays. Opt: delimiter (auto, `,`, `;`, tab, `|`); first row is header; detect numbers, booleans and null; empty cells as null; indent. How: in-house. Edge: quoted delimiters and line breaks, uneven rows, blank or repeated headers (renamed, with a warning), numbers JSON cannot hold exactly (kept as strings). Err: unclosed or misplaced quote with position. Tests: RFC 4180 fixtures; round-trip with JSON to CSV. Docs: type rules, delimiter detection. **Added 2026-12-24:** nested objects from dotted column names.

**JSON to XML** (`transform`) — In: JSON. Out: XML 1.0. Opt: root element name; array item element name; attribute prefix convention (e.g. `@`). How: in-house serializer with escaping. Edge: keys invalid as XML names (sanitise + report), null, mixed arrays, big numbers raw. Tests: output well-formed (parsed by test XML parser); fixtures. Docs: mapping is a convention, not a standard; lossy cases listed. **Added 2026-12-24:** names of the root and the item elements.

**JSON to YAML** (`transform`) — In: JSON. Out: YAML 1.2. Opt: indent; quote style. How: `yaml` library (candidate) from lossless tree to preserve number text where possible. Edge: strings like `yes`, `no`, `on`, `null`, `1e3` must be quoted; multiline strings; big numbers. Tests: YAML output parsed back equals source (for safe numbers); quoting fixtures. Docs: YAML 1.2 target, 1.1-parser caveats.

**JSON to TypeScript** (`transform`, Wave 3) — In: JSON sample(s). Out: TS interfaces/types. Opt: root name; `interface` vs `type`; optional detection from arrays; readonly. How: in-house inference (or evaluated library). Edge: empty arrays (`unknown[]`), mixed types (unions), invalid identifiers (quoted keys), recursion not inferable. Tests: output compiles with `tsc` in tests; fixtures. Docs: inference rules and limits (single sample ≠ schema). **Added 2026-12-24:** name of the root type, unions for repeated words.

### CSV and Excel
**CSV to Excel** (`transform`) — In: CSV or TSV. Out: .xlsx with one sheet. Opt: delimiter, sheet name, header row (bold, frozen, filter), numbers and dates. Edge: leading zeros, more than 15 digits, decimal comma in files with semicolons, dates before March 1900. Lim: 10 MiB, Excel's own limits.
**Excel to CSV** (`transform`) — In: .xlsx file, or pasted cells. Out: CSV. Opt: sheet, delimiter, skip empty rows, UTF-8 mark. Edge: 1904 dates, durations, formulas without a saved result, hidden sheets. Lim: 10 MiB packed, 200 MB unpacked.
**JSONPath Tester** (`transform`) — In: JSON and an expression. Out: values, normalized paths or both. Edge: `^` and `$` are ordinary characters in I-Regexp. Lim: 5 MiB, 100,000 matches, 5 s.

**JSON to code** (`transform`, six tools): In: a JSON sample or JSON Lines. Out: classes. Opt: class name, style, library, dates. Edge: reserved words, two keys with the same name in the language, mixed types, fields that are always null, whole numbers beyond 64 bits. Lim: 5 MiB, 300,000 values, 500 levels.

**TOML to JSON, JSON to TOML** (`transform`): Edge: `inf` and `nan` become null with a warning; nulls are left out with a warning; integers keep every digit. Lim: 5 MiB, 100 levels.

**JWT Encoder** (`transform`): In: payload and secret. Out: a signed token. Warns about short secrets and times in milliseconds. No RS256 or ES256, because a private key does not belong on a web page.

**Bcrypt Generator** (`generate`): Out: a hash with `$2b$`, `$2y$` or `$2a$`, or whether a password fits one. Sec: salt from `crypto.getRandomValues`, nothing stored. Lim: cost 15.

**PX to REM Converter** (`form-convert`): In: px, rem, em, pt or %, up to 1,000 sizes.

**Invisible Character** (`generate`): seven characters to copy, and a field that names what was pasted. **Invisible Character Detector** (`transform`): lists each kind with its first place. Lim: 10 MiB.

### XML (shared: worker-compatible parser, DTD/external entities disabled, entity-expansion cap; well-formedness only)
**XML Formatter** — In: XML. Out: indented XML. Opt: indent; preserve whitespace in mixed content (default on). Edge: CDATA, comments, PIs, `xml:space="preserve"`, namespaces, encoding declaration. Err: not well-formed → first error with line/col. Tests: well-formedness corpus; output re-parses to same infoset (whitespace rules aside). Docs: no schema validation; whitespace handling.
**XML Minifier** — Out: whitespace between elements removed where not significant (a space on one line between two elements stays, white space with a line break is indentation); comments optionally removed. Edge: mixed content and `xml:space` preserved. Tests: infoset equality fixtures. Docs: what is considered insignificant.
**XML Validator** — Out: well-formed or first error. Docs: explicitly "well-formedness check, not DTD/XSD validation". Tests: W3C XML conformance subset (licence check) or curated fixtures.
**XML to JSON** — Opt: attribute prefix, text key, always-array option. No object gets the same key twice: on a clash the attribute becomes `@name` or the text `#text`, with a warning. Edge: mixed content, namespaces, repeated elements → arrays. Tests: fixtures; documented mapping inverse of JSON to XML where possible.
**XML Viewer** (`tree`) — In: XML text or file. Out: collapsible tree of elements, attributes, namespace declarations, text, CDATA, comments, instructions and the XML declaration; copy XPath, value or source. How: shared XML parser, source ranges kept. Edge: default namespace → `*[local-name()='x']`, because a plain name matches nothing in XPath 1.0; text next to CDATA is one text node, as in the XPath data model; layout white space has no row. Err: first error with position; DOCTYPE refused. Sec: text nodes only. Lim: 10 MiB, 500,000 rows with attributes. Tests: every path evaluated by the browser's own XPath engine. Docs: prefixes, positions, what is left out.

### SQL
**SQL Formatter** — In: SQL. Out: formatted SQL. Opt: dialect (standard, PostgreSQL, MySQL, SQL Server), keyword case, indent. How: in-house tokenizer (ADR-040). Edge: unknown syntax → formatter must not drop tokens (test: token sequence preserved ignoring whitespace). Err: library parse errors surfaced with location. Tests: token-preservation property; dialect fixtures. Docs: formatting only — not validation or execution.
**SQL Minifier** — Out: single-line SQL (`GO` keeps its own line for SQL Server). Opt: dialect (as SQL Formatter), remove comments (default on, except optimizer hints `/*+ … */` kept). How: tokenizer (same lib if exposed, else in-house). Edge: `--` comments need newline conversion, string literals with quotes/escapes per dialect, quoted identifiers. Tests: token-preservation property. Docs: dialect caveats.

### Encoding
**Base64 Encoder** — In: text (UTF-8) or file bytes. Out: Base64. Opt: standard / URL-safe (RFC 4648 §5), padding, 76-char line wrap (MIME). How: platform (`btoa` on binary string is unsafe for non-Latin1 → use byte-based encoder). Edge: emoji, empty input, large files (worker). Tests: RFC 4648 test vectors. Docs: Base64 is encoding not encryption.
**Base64 Decoder** — In: Base64 text. Out: UTF-8 text if valid, else binary download with detected size. Opt: URL-safe auto-detect; ignore whitespace. Err: invalid characters/padding with position. Sec: decoded binary never rendered (no image preview in v1). Tests: RFC vectors, invalid inputs. Docs: how invalid UTF-8 results are handled.
**URL Encoder** — In: text. Out: percent-encoded. Opt: component mode (`encodeURIComponent`) vs full URL mode (`encodeURI`), `+` for spaces (form encoding) option. Tests: RFC 3986 reserved/unreserved fixtures. Docs: when to use which mode.
**URL Decoder** — Out: decoded text. Opt: treat `+` as space. Err: malformed `%` sequences reported with position (no exception). Tests: malformed fixtures. Docs: double-encoding detection hint. **Added 2026-12-24:** a list of the parts of an address and its query parameters.
**JWT Decoder** (`transform` with panels) — In: compact JWS. Out: header JSON, payload JSON, signature (raw), human dates for `exp`/`iat`/`nbf`, expiry status. Opt: none. How: base64url decode + lossless JSON display. Edge: JWE (5 parts) → "encrypted token, cannot decode", `alg: none` warning, invalid base64url. Sec: no network; no storage; notice "signature is not verified"; warn users not to paste production secrets on shared machines. Tests: RFC 7519 examples. Docs: decode ≠ verify.
**Image to Base64** (`transform`) — In: image file or SVG code. Out: data URI (default), Base64, HTML tag or CSS rule. How: in-house; type and size from the header. Edge: wrong file extension, unsupported file, huge dimensions. Lim: 10 MiB. Sec: SECURITY.md §3. Tests: real images of every format. Docs: size increase, when not to inline.
**Base64 to Image** (`transform` with its own output panel) — In: Base64, data URI, `<img>` tag or CSS `url()`. Out: image preview and a file with the right extension. Edge: missing padding (warning), declared type that differs from the bytes (warning), more than one image, data that is not an image. Lim: 15 MiB. Sec: SECURITY.md §3. Tests: hostile SVG in every browser. Docs: accepted formats.
**Binary Translator** (`transform`) — In: text or binary digits. Out: the other one. Opt: direction (auto by default), separator, invalid bytes (error or replace). Edge: groups of 7 bits, missing digits, invalid UTF-8. Lim: 10 MiB. Tests: round trip, positions. Docs: how letters become bits.
**Hex to Text** (`transform`) — In: hex digits or text. Out: the other one. Opt: direction, separator, uppercase, invalid bytes. Edge: prefixes, odd digit count, invalid UTF-8. Lim: 10 MiB. Tests: round trip, positions. Docs: accepted formats.

### HTML
**HTML Formatter** — In: HTML. Out: formatted HTML (text). Opt: indent, wrap width. Elements with an optional end tag end where the HTML Standard says, without a warning. How: Prettier standalone HTML (candidate; heavy, lazy-loaded) — evaluate size/worker compatibility first. Edge: `pre`/`textarea` content, inline elements whitespace, embedded script/style. Sec: never rendered. Tests: idempotence; fixture outputs. Docs: formatting may change whitespace-sensitive inline layout — stated.
**SVG Viewer** (`transform` with `outputView`) — In: SVG code or file. Out: drawing with zoom and three backgrounds, size, `viewBox`, elements, warnings; the code with missing namespaces added. How: shared XML parser and `svg-shared` (ADR-057). Edge: no size, percentages, inline code without `xmlns`, DOCTYPE with text entities, sprites. Err: first XML error with position; not an SVG. Lim: 5 MiB, 200,000 drawn elements. Sec: ADR-051. Tests: hostile file, sizes, references that multiply. Docs: what each problem does to the reader's page.

**SVG to PNG** (`transform`, `outputView.ownExport`) — In: SVG code or file. Out: PNG to download or copy, at a chosen width, height or 1–4×, transparent or filled. How: `svg-shared` in the engine, then `<img>` to canvas on the page (ADR-058). Edge: no size, sizes above the canvas limit, `<foreignObject>` where the browser blocks export, linked files. Err: first XML error with position; size limits as text beside the buttons. Lim: 5 MiB, 200,000 drawn elements, 8,192 px per side, 16,777,216 px. Sec: ADR-051. Tests: real PNG size and pixels, embedded image, hostile file. Docs: which size to choose.
**HTML Minifier** (deferral recommended) — see deferral table; spec to be written only if a library passes evaluation.
**HTML Entity Encoder** — In: text. Out: entities. Opt: only `& < > " '` (minimal, default) / all non-ASCII numeric / named where available. Tests: round-trip with Decoder. Docs: which characters must be escaped in which context.
**HTML Entity Decoder** — How: in-house HTML5 named-entity table + numeric references (no `innerHTML`/`DOMParser`). Edge: legacy entities without semicolon, invalid code points (replace per HTML spec), unknown names left as-is. Tests: WHATWG entity list fixtures. Docs: decoding rules.

### CSS
**CSS Formatter** — How: Prettier standalone CSS (candidate). Opt: indent. Edge: comments, `@media`/`@supports`, custom properties. Tests: idempotence, fixtures. Docs: no semantic changes.
**CSS Minifier** — How: `csso` or Lightning CSS WASM (candidates, evaluate size/browser support). Opt: restructure on/off (off = safe whitespace/comment removal only, default). Edge: `/*! preserved */` comments, custom properties, `calc()` spaces. White space is removed only where it is known to have no meaning. Tests: fixtures; minified output parses. Docs: what each level removes.

**Color Converter** (`form-convert`) — In: HEX (3, 4, 6, 8 digits), `rgb()`, `hsl()`, `hwb()`, `oklab()`, `oklch()`, 148 names, or the browser's color picker. Out: HEX, RGB, HSL, OKLCH, name, contrast ratio and WCAG level. Opt: comma or space notation, background. Edge: alpha in color and background, outside sRGB, `none`, angle units. Err: what is wrong with which value. Tests: CSS Color 4 values, reading back what was written, a browser as second opinion. Docs: which format to use when.

### PDF (shared: ADR-079; files up to 100 MB, opened in memory only)
- **Every new file** holds only what its pages use. Text, images, comments, form fields, tags and bookmarks of removed pages are not in it.
- **Locked files** ask for their password in the row of the file. What the tools save has no password, except in Protect PDF.
- **Signatures** are no longer valid after any change; the message says so when the source had one.
- **Err:** not a PDF, damaged, password needed, password wrong. A page range names the page that is missing.
- **Lim:** 50 files (Merge), 20 files (batch tools), 1,000 pages in the grid (Organize), 500 new files (Split).
- **Tests:** a second reader (PDF.js) checks everything that pdf-lib writes. `docs/TESTING.md §60`.

### Generators (`generate`)
**UUID Generator** — Out: list of UUIDs. Opt: version v4 (default) / v7; count (1–1000, limit benchmarked); uppercase; hyphens. How: `crypto.randomUUID` (v4); in-house v7 per RFC 9562 with monotonic counter within batch. Tests: format/version/variant bits; v7 ordering within batch. Docs: v4 vs v7 trade-offs. **Added 2026-12-24:** reads a UUID: version, variant and the time in v1, v6 and v7.
**Password Generator** — Out: passwords. Opt: length (8–128), character classes, exclude ambiguous, require each selected class, count. How: `crypto.getRandomValues` + rejection sampling. Sec: never `Math.random`; not stored; no network. Tests: distribution sanity (statistical, seeded where possible), class requirements, no modulo bias (unit on sampler). Docs: entropy estimate formula shown (computed). **Added 2026-12-24:** passphrases of 3 to 12 words from the EFF large word list.
**Image Converter, Compressor, Resizer** (`image`) — In: up to 30 PNG, JPEG, WebP, GIF, AVIF, BMP or ICO files of 50 MB and 50 million pixels. Out: PNG, JPEG or WebP, singly or as ZIP. Edge: browsers without WebP output (Safari), canvas limits of phones, rotation notes, animation, names that repeat, files that would grow. Tests: engines for sizes, names, ZIP, palette PNG and the size search; browser tests read the saved files. Docs: what is lost.
**Image Color Picker** (`image`) — In: one image. Out: HEX, RGB, HSL, OKLCH of a pixel or an average; six main colors; a list of picked colors. Keyboard: arrows, Shift, Enter.
**Rotate, Black and White, Watermark, Round Corners** (`image`) — In: as Image Converter. Out: the same format where the browser can write it, otherwise PNG; PNG or WebP with transparency. Edge: rotation notes are applied first, empty corners, long watermark texts, images of different sizes in one batch. Tests: geometry and colors in the engines, pixels of saved files in the browser.
**PNG to ICO** (`image`) — Out: one ICO file per image with 16, 32 and 48 px, seven Windows sizes or one size. Edge: images that are not square or too small. Docs: where the file goes on a website.
**Change Image DPI** (`image`) — Out: the same JPEG or PNG with another number in JFIF, EXIF or pHYs; other formats become PNG. The rest of the file, camera details included, stays. Edge: files without the note, cut off files, units per centimeter.
**Crop, Blur** (`image`) — In: one image. Out: the format of the original, or PNG. Edge: fixed shapes stay exact to the pixel; a blur starts from large squares so that it cannot be sharpened back easily.
**Image Metadata Remover** (`image`) — In: JPEG, PNG or WebP. Out: the same file without EXIF, XMP, IPTC, comments, text parts and appended data; the color profile and the turning note stay.
**Merge, Split, GIF Maker** (`image`) — Lists of images with order; one result or a ZIP. Edge: size limits of browsers and phones are refused with a message.
**Images to PDF** (`image`) — In: up to 100 images, as above. Out: one PDF, one image per page. Opt: page size, orientation, margin, full quality or smaller file. Edge: JPEG with rotation note, CMYK, other color profile or data after its end; transparency. Tests: offsets and lengths of the PDF, PNG filters, JPEG parser; browser test saves and checks a PDF. Docs: no OCR, no opening of PDF files.
**QR Code Generator** (`generate`) — In: text, Wi-Fi details (ZXing format) or a contact (vCard 3.0). Out: QR code as PNG or SVG. Opt: error correction, colors, no background, margin, size. Edge: whole pixels per module; WPA password under 8 characters; up to version 40. Tests: reference symbols from segno, capacities of ISO/IEC 18004.
**Lorem Ipsum Generator** (`generate`) — Out: sentences built at random from the passage's words. Opt: unit (100 paragraphs, 500 sentences, 10,000 words), familiar start, `<p>` tags. Tests: exact counts, no word twice in a row. Docs: when real text is better.
**Random String Generator** — Opt: charset presets/custom, length, count. Shares sampler. Tests/Docs as above, noting not for cryptographic keys unless length/charset adequate (entropy shown).

### Text
**Case Converter** (`transform`) — Opt: UPPER, lower, Title, Sentence, camelCase, PascalCase, snake_case, kebab-case, CONSTANT_CASE. How: in-house; word splitting via `Intl.Segmenter` + case-boundary rules. Edge: acronyms (`HTTPServer`), digits, punctuation inside words (a dot splits, an apostrophe is dropped), non-Latin scripts (no case), locale (Turkish dotless i — default locale-independent). Tests: fixture table per mode. Docs: splitting rules. **Added 2026-12-24:** small words stay lowercase in Title Case, as an option.
**Word Counter** (`stats`) — Out: words, characters (graphemes), characters without spaces, bytes (UTF-8), lines, paragraphs, sentences (approximate), reading time (assumption stated). How: `Intl.Segmenter`. Edge: CJK (no spaces), emoji sequences. Tests: fixtures incl. CJK/emoji. Docs: definitions of each metric. **Added 2026-12-24:** the ten most used words, with or without common English words.
**Text Diff** (`compare`) — Opt: line/word/char granularity; ignore whitespace; ignore case. Out: both texts by line with changed words marked, as in JSON Diff (ADR-068), or one text in word and character mode. Two lines are one changed line if they share enough words. Auto-compare pauses above the soft limit, as in JSON Diff. How: `diff` (jsdiff) candidate in worker. Lim: timeout + size limit. Tests: fixture diffs. Docs: algorithm (Myers) and limits.

**Remove Duplicate Lines** (`transform`) — In: lines of text. Out: lines. Opt: which copies stay, sort (whole numbers by value), ignore case, trim, empty lines. Edge: blank lines separate groups and are not duplicates; line break kind is kept; lines that differ only in outer spaces give a note. Lim: 10 MiB. Tests: each option, 200,000 lines against a `Set`. Docs: what counts as the same line. One page, not one per option.

### YAML (shared: `yaml` candidate, core schema, alias-count cap, no custom tags)
**YAML Formatter** — Opt: indent; preserve comments (default on; a comment in an inline collection stays with its entry). Edge: multi-document streams, anchors/aliases, YAML 1.1 booleans. Err: parse errors with line/col. Tests: idempotence; bomb payload bounded. Docs: YAML version handled.
**YAML Validator** (`transform`, report) — In: YAML. Out: verdict, documents, depth, tags. Warnings: repeated keys, `yes`/`no`/`on`/`off`, octal, base 60, dropped zeros, whole file read as one text. Edge: GitHub workflow key `on`, custom tags. Lim: as YAML Formatter; 50 warnings listed. Tests: second parser. Docs: values that need quotes; no schema check.
**YAML to JSON** — Out: JSON (array for multi-document, opt). Edge: non-string keys (stringified + warning), timestamps (kept as strings in core schema), big ints, anchors. Tests: YAML test-suite subset (licence check) / fixtures. Docs: type mapping table.

**HTML Viewer** (`transform` with its own preview panel, because only one tool needs it) — In: HTML text or file. Out: rendered static page. Opt: tablet (768 px) or phone (390 px) width, and a large view in a dialog that keeps our title bar and a margin. How: `srcdoc` frame, rules in ADR-050. Edge: fragments, pages with their own CSP, large pages. Lim: 2 MiB. Sec: SECURITY.md §3 exception. Tests: hostile page in every browser. Docs: what is shown and what is blocked.
**Markdown Viewer** (`transform` with `outputView`) — In: Markdown text or file. Out: live preview and HTML. Opt: content only or full page; source HTML as text (default) or kept in the output. How: ADR-055. Edge: raw HTML, script links, front matter, deep nesting. Lim: 2 MiB, automatic up to 256 KiB, preview up to 50,000 elements. Sec: SECURITY.md §3. Tests: CommonMark examples, hostile input. Docs: supported syntax and what GitHub adds.

### Developer utilities
**Regex Tester** (`regex`) — In: pattern, flags, test text. Out: matches, groups (named), indices; optional replace preview. How: platform `RegExp` in worker with hard timeout; terminate on timeout. Edge: invalid pattern → error message from engine; zero-length matches; `v` flag availability per browser (feature-detect). Sec: ReDoS contained by timeout. Tests: fixtures; timeout test with catastrophic pattern. Docs: JavaScript flavour only; flag meanings. **Added 2026-12-24:** matches are marked in the text, and a syntax reference inserts into the pattern.
**Unix Timestamp Converter** (`form-convert`) — In: timestamp or date, or up to 1,000 of them, one per line. Out: ISO 8601 UTC, local time, relative time, seconds/ms/µs; several lines give a table, with unreadable lines marked in place. Opt: unit (auto: ≥1e11 treated as ms, ≥1e14 as µs — rule stated), time zone (Intl), time of day (as entered, start or end of the day in the target zone; a date without a time names a day in that zone). Edge: negative, >2038, non-integer, invalid dates. Tests: fixtures across zones (fixed TZ in tests). Docs: detection rule, leap seconds not represented. **Added 2026-12-24:** every browser time zone, searchable.
**Cron Expression Parser** (`form-convert`) — In: cron expression. Out: human description, next N run times in selected TZ, field breakdown. Opt: dialect (5-field POSIX default; Quartz 6/7 in `src/engines/cron-quartz/`, chosen by the user and never guessed; switching rewrites the expression when the other dialect can say the same). How: candidate library or in-house. Edge: `L`, `W`, `#` (Quartz only), day-of-month/day-of-week OR semantics (POSIX), but both must match when either field starts with `*`, including `*/n` (Vixie cron and cronie), DST transitions. Err: invalid field with position. Tests: fixtures incl. DST. Docs: dialect differences explicitly. **Builder** (`src/engines/cron-build/`, `CronBuilder.tsx`, passed to the form through `FormConvertConfig.extra`): form choices write the expression, and a typed expression sets the form when the form can show it exactly. Only steps that divide an hour or a day evenly are offered. `COMMON_SCHEDULES` feeds both the menu and the table on the page; a test keeps them equal.
**Hash Generator** (`transform`) — In: text (UTF-8) or any file (raw bytes). Out: digest as hex or Base64. Opt: algorithm (SHA-256 default, SHA-384, SHA-512, SHA-1, MD5), format. How: in-house, synchronous. Edge: empty input, lone surrogates (rejected), CRLF in files kept. Lim: 10 MiB. Tests: published vectors and `node:crypto` comparison. Docs: hashing is not encryption; not for passwords. **Added 2026-12-24:** all hashes together, HMAC with a text, hex or Base64 key.
**cURL Converter** (`transform`) — In: one curl command, quoted for bash, cmd or PowerShell. Out: JavaScript, Python, PHP, Go or C#. Edge: `$` in double quotes stays as text; several addresses give the first; big numbers in JSON keep their digits; headers that browsers refuse give a note. Tests: generated JavaScript is run.
**Chmod Calculator** (`form-convert`) — In: 755, `-rw-r--r--` or `u=rwx,go=rx`, or boxes. Out: number, letters, words, command, umask. Tests: all 4,096 modes, compared with `chmod` and `stat`.
**Subnet Calculator** (`form-convert`) — In: one address with a prefix or IPv4 mask. Out: network, usable range, broadcast, masks, counts, kind of range (IANA registries). Opt: divide into 2 to 256 equal networks. Edge: /0, /31, /32, IPv4 inside IPv6, leading zeros refused, wildcard mask recognized. Tests: `node:net` as second opinion, RFC 5952 examples. Docs: common sizes, cloud providers reserve more.
**Number Base Converter** (`form-convert`) — In: whole number or fraction, with optional sign, `0x`/`0b`/`0o` prefix and separators. Out: decimal, binary, octal, hex and one more base. Opt: input base (Auto by default), extra base, fixed width (8 to 128 bits), digit groups. How: in-house, exact `BigInt` fractions. Edge: digits without a prefix are decimal unless they contain A to F (stated above the result), decimal comma (rejected), fractions that never end (cut after 64 digits and marked). Lim: 4,096 characters. Tests: values from Python, round trip through all bases. Docs: detection rule, two's complement.
