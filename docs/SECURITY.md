# Security, Privacy and Threat Model

Authoritative for: threats, mitigations, data-handling rules, CSP, third-party script policy and privacy wording.

## 1. Assets and trust boundaries
| Asset | Sensitivity | Where it lives |
|---|---|---|
| User input/output (may contain secrets: JWTs, API payloads, PII, credentials) | **High** | Browser memory (page + worker) only |
| Preferences, tool settings without free text (ADR-071), favorite/recent tool IDs | Low | `localStorage` |
| Site integrity (HTML/JS served) | High | Cloudflare, GitHub, build pipeline |
| Deployment credentials | High | GitHub Actions secrets only |

Trust boundaries: user ↔ page; page ↔ third-party scripts (same origin = **no boundary**); page ↔ worker (same origin, message passing — **not a security boundary**); repo ↔ CI ↔ Cloudflare.

## 2. Data-handling rules (non-negotiable)
1. User content never enters: URLs (path, query, fragment), analytics, error reports, logs, `localStorage`/`IndexedDB`/cookies, `postMessage` to other origins, network requests of any kind. The one way in from outside is our own browser extension, through messages inside the browser (ADR-100).
2. Only tool IDs and preferences are persisted (ARCHITECTURE.md §6).
3. No input persistence by default. A future "restore last input" feature requires an ADR, explicit opt-in and a clear control.
4. Clipboard: read only on explicit user action (Paste button); never auto-read; write only on Copy.
5. Downloads are generated locally with `Blob`/`URL.createObjectURL` and revoked after use.

## 3. Threats and mitigations
| Threat | Vector | Mitigation |
|---|---|---|
| XSS via tool output | Rendering formatted HTML/XML/Markdown output as markup | Outputs are text only: CodeMirror documents or `textContent`. No `innerHTML`/`set:html`/`dangerouslySetInnerHTML` with user data (AGENTS R9); lint rules ban them, and every other markup-parsing DOM method, in all `.ts`, `.tsx` and `.astro` files outside an allowlist. HTML tools never preview-render user HTML, with one exception below. |
| Hostile HTML in HTML Viewer | Scripts, trackers, forms or navigation in a page the user pastes | **Documented R9 exception (ADR-050):** only `HtmlPreviewFrame.tsx` may use `srcdoc`, in an `<iframe>` with an empty `sandbox` and a policy placed before the user's markup that allows inline styles and `data:` images and fonts only. Tags that make a browser connect to another host without a request (hints, frames, links) are disarmed. The preview starts on a button press, is labelled, and never fills the window. `tests/e2e-html-css/html-viewer.spec.ts` checks that a hostile page opens no connection, runs nothing and cannot navigate. |
| Hostile Markdown | Raw HTML, script links or trackers in Markdown Viewer | The preview is built from React elements in `MarkdownPreview.tsx`; no markup is parsed (ADR-055). Tags are shown as text, images are not loaded, and only `http`, `https`, `mailto` and `tel` links work, in a new tab. The HTML output is text and safe by default; keeping source HTML is an option for trusted text. `tests/e2e-html-css/markdown-viewer.spec.ts` expects no script, request or connection. |
| Hostile images | Scripts or remote addresses in an SVG, a wrong declared type, or a small file with huge dimensions | Only `ImagePreview.tsx` draws user images, always in `<img>` (ADR-051; lint rule). The type comes from the bytes. SVG uses a `data:` address, so it never belongs to our origin. No preview above 50 million pixels. SVG Viewer draws a copy without DOCTYPE and entities, and nothing when nested references would draw more than 200,000 elements (ADR-057). SVG to PNG draws the same copy on a canvas (ADR-058). The image tools refuse SVG and draw raster images on a canvas after the same size check; new files carry no metadata (ADR-062). Images to PDF copies JPEG data without its metadata segments and without anything after the end of the picture; file names never enter the PDF (ADR-063). A browser test loads a hostile SVG in every tool that draws one and expects no script and no connection. |
| Hostile PDF files | Scripts, links, forms, huge pages or broken structures in a PDF | PDF.js draws pages to a canvas in its own worker. Its sandbox for PDF scripts, XFA forms and WebAssembly are off, and links and forms are never rendered as elements (ADR-079). Changes run in a second worker that ends with each task. Page sizes are capped by `pageSize()`, file sizes at 100 MB. The files that PDF.js fetches are our own, under `/pdfjs/`. |
| JSON-LD injection | Registry/content strings inside `<script type="application/ld+json">` | **Documented R9 exception:** only `src/components/seo/JsonLd.astro` may use `set:html`, only with `serializeJsonLd()` output, which escapes `< > &` and U+2028/2029; unit test with `</script>` payloads; `check:seo` rejects any unescaped `</script` inside JSON-LD. |
| XSS via content/registry | Markdown in content files | Content is repo-controlled and reviewed; Markdown rendered at build time; raw HTML in Markdown disallowed by lint except allowlisted elements. |
| Malicious XML | Entity expansion ("billion laughs"), external entities/DTD fetch | Parser configured with DTD processing off / entity-expansion limits; no network access from parsers; tests with known attack payloads; worker + timeout + size limits. `DOMParser` not used in workers. |
| Malicious YAML | Alias/anchor expansion bombs, custom tags | Library configured with alias-count limits and core schema only (no custom tags/types); tests with bomb payloads. (JS YAML parsers do not execute code, but verify the chosen library's options.) |
| Prototype pollution | Converting user JSON/YAML/XML into objects with `__proto__`/`constructor` keys | Engines that build objects use `Object.create(null)` or `Map`; never `Object.assign`/deep-merge user data into shared objects; tests with `__proto__` payloads. The JSON Minifier builds no objects. |
| ReDoS | Patterns from the user in Regex Tester and in schemas; any internal regex over user input | Both tools run only in a worker with hard timeout → `terminate()`. Captured text and replacement previews are capped at 2 MiB, because lookaheads and `` $` `` templates can multiply the input. Internal regexes over user input reviewed for super-linear patterns (lint: `eslint-plugin-regexp` candidate). |
| Main-thread freeze | Input that makes an engine rescan text it has already read | Small inputs run on the main thread without a timeout, so engines must stay close to linear. `tests/unit/security-audit.test.ts` holds the inputs that once took seconds. |
| Memory exhaustion / tab crash | Huge inputs, deep nesting, diff of large texts | Benchmarked soft/hard limits per tool; iterative parsers; worker isolation so the UI stays responsive; clear `INPUT_TOO_LARGE` errors. |
| Malicious files | Uploading binaries, huge files, wrong encodings | Size check before reading; strict UTF-8 decoding; files never executed or uploaded, and rendered only as described above for images, HTML Viewer and Markdown Viewer. |
| Clipboard abuse | Page writing unexpected clipboard content | Write only exact output on explicit Copy. |
| Palette/search injection | User-typed queries rendered in results | All palette/directory DOM built with createElement/textContent; highlights via text nodes + `<mark>`; E2E types `<img onerror>` and asserts no element is created (Prompt 09) |
| Storage tampering | Malformed `localStorage` values (other scripts, extensions) | Validate shapes on read; drop unknown tool IDs; never `eval` stored data. |
| Dependency compromise | Malicious/compromised npm packages, typosquats | Minimal dependencies (AGENTS R3); lockfile committed; `pnpm audit --prod` in CI; Dependabot/Renovate with review; no install scripts unless allowlisted (`pnpm` `onlyBuiltDependencies`); pin GitHub Actions by commit SHA. |
| Supply chain of build/deploy | Stolen Cloudflare token | API token limited to Workers scripts in one account, stored as a GitHub repository secret and used only by the manually started `deploy.yml`. The repository is public since 2026-12-23, so required reviewers, environment secrets and branch protection are now available, but not set up (DEPLOYMENT.md §5, RISKS.md T39, T41). |
| Third-party script access to editor data | Ads/analytics scripts running in page | See §4. |
| Another page or extension asking for selected text | Messages to the browser extension | The extension answers only the site of its build, only in the tab it opened and at the address it opened, and only once (ADR-100). The site shows the text as text in the editor and takes nothing else from the answer. |
| Clickjacking | Framing the site | `frame-ancestors 'none'` + `X-Frame-Options: DENY`. |

**Web Worker limitations:** workers run on the same origin, can make network requests (`fetch`) and receive whatever the page sends. They give responsiveness and crash/timeout containment, not confidentiality. Do not describe them as a security feature.

## 4. Third-party scripts — evaluation
Any script executing in the page's origin (AdSense, GA4, tag managers, chat widgets) has full DOM access: it can technically read textarea/CodeMirror contents and observe input events. Browser-side processing therefore does **not** guarantee that data stays private when such scripts are present. There is no reliable way to hide same-document DOM from a same-origin script.

What a same-origin third-party script could access (assessed per item):
| Data | Accessible to in-page third-party JS? | Notes |
|---|---|---|
| Editor input / processed output | Yes | DOM and CodeMirror state are readable; input events observable |
| Uploaded file contents | Yes, once read into the page | File objects held by page code; editor shows contents |
| Clipboard | Not directly without its own user gesture/permission | But the copied output is visible in the DOM anyway |
| `localStorage` | Yes | Holds only tool IDs/preferences (§2), so low impact |
| Worker memory | Not directly | But input/output pass through the page before and after the worker |

**Initial privacy architecture (until ADR-066):** no third-party scripts anywhere (launch), `connect-src 'self'` CSP, no persistence of content, no error reporting. Limitations: browser extensions installed by the user can still read page content; Cloudflare sees request metadata (never content). These limitations are stated in the privacy policy. Ordinary same-origin iframes give no isolation; only a **cross-origin** sandboxed frame would (ADR-012 option c).

Policy:
| Phase | Third-party scripts on tool pages |
|---|---|
| Launch (R0–R2) | **None.** No analytics, no ads, no tag manager (ADR-011, ADR-012). Ended for analytics by ADR-066. |
| Ads (R3) | Allowed on tool pages and guide articles (ADR-012 option b, accepted 2026-12-22), with accurate disclosure and the §6 wording for pages with third-party scripts. The ad script can read editor contents. |
| Analytics (ADR-066) | GA4, after consent in the EEA, the UK and Switzerland, on every page except the five tools in `NO_ANALYTICS_TOOL_IDS` and the 404 page. Page views, and since ADR-126 one event, `tool_result`, that carries only the tool's ID and the address of the page. Another event added later may carry only `tool_id`, `action` (`process`, `copy`, `download`, `error_code`) and a size **bucket**, never content. |

Consent: if personalised ads or non-essential cookies are used for EEA/UK/CH visitors, a Google-certified CMP is required for personalised ads, and non-personalised ads still use cookies that need consent where local law requires it. Checked 2026-12-22 (ADS_RESEARCH.md); check again before R3.

## 5. Advertising safeguards (when enabled)
- Ad containers placed per DESIGN.md §5.9; never adjacent to Copy/Download in a way that invites mis-clicks.
- No user content in ad targeting parameters, page URL or `data-*` attributes.
- Ad script loaded `async` after the workspace is interactive; failures leave the reserved slot (no layout shift).
- Separate performance and privacy evaluation with ads on (TESTING.md §6).

## 6. Privacy claims (approved wording)
| Context | Wording |
|---|---|
| Tool page, no third-party scripts | "No upload. Stays on your device." (ADR-124; before: "Runs in your browser. Your input is not uploaded to our servers.", ADR-080). It is about the text or file in the tool; a tool that sends anything must not show it. |
| Tool page with third-party scripts present | "Processed locally in your browser. We do not upload your input. Third-party scripts for advertising run on this page; see our Privacy Policy." |
| Tool page where Google Analytics can run (ADR-066) | The first wording above stays, because it is still true. The banner and the Privacy Policy name Google and say that its script could technically read the page. |
| Never | "100% private", "your data never leaves your device", "secure", "encrypted" (unless true and specific) |

The privacy policy must accurately list: hosting logs at Cloudflare (IP, user agent, URL — which contains no user content), local storage keys, and any third parties once added. Legal review recommended before public launch (RISKS.md Q5).

## 7. Content Security Policy
Delivered via `_headers` (DEPLOYMENT.md §4):
```text
Content-Security-Policy: default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self'; img-src 'self' data: blob: https://www.googletagmanager.com https://*.google-analytics.com; media-src 'self' blob:; font-src 'self'; connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'; upgrade-insecure-requests
```
- **Google Analytics (ADR-066):** the Google hosts are the ones that Google documents for Analytics without advertising features. They widen the policy: injected markup could load any script from `googletagmanager.com`, or send data to Google. The rules against unsafe HTML (R9) are what prevent injection.
- **Seven routes name no other host (ADR-066, ADR-085):** `/bcrypt-generator`, `/jwt-decoder`, `/jwt-encoder`, `/markdown-viewer`, `/password-generator` and `/random-string-generator` keep the launch policy (`'self'` only), and `/html-viewer` has its own. A tool added to `NO_ANALYTICS_TOOL_IDS` needs the same block in `_headers`; a unit test compares the two.
- **HTML Viewer (ADR-050):** `/html-viewer` uses `style-src 'self' 'unsafe-inline'` and adds `frame-src 'none'`, because its preview frame inherits the page policy. Its `img-src` has no `'self'`, so that a pasted page cannot request images from our host; the page embeds its tab icons instead. A unit test keeps every other directive equal to the six strict routes. No third-party script, including ads, may run on this route.
- `public/theme-init.js` runs before first paint as a same-origin external script (ADR-033). `check:build` checks built HTML for inline executable scripts, styles and style attributes.
- The workspace mounts React from an external bundle. Each CodeMirror view uses a shadow root with constructable stylesheets (ADR-036). Workspace E2E exercises the editor and worker with the actual `_headers` served by Wrangler.
- `connect-src` restricts connections to the current origin and Google Analytics. Workspace processing uses in-memory engine calls or worker messages. Browser tests check that sample user content stays out of requests and storage.
- Ads will require a looser CSP on tool pages and guide articles. How to do that is still open (ADR-012). Other pages keep this policy.

The local static build also serves `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` and `Strict-Transport-Security` from `public/_headers`. HSTS was added on 2026-12-24, after HTTPS worked on the apex and on `www` (DEPLOYMENT.md §4).

## 8. Security testing
See TESTING.md §4.4: payload corpus tests (XSS strings rendered as text, `__proto__`, XML/YAML bombs, ReDoS patterns), CSP violation monitoring in E2E (fail on any `securitypolicyviolation` event), network assertion in E2E (no requests other than same-origin static assets during tool use), dependency audit. Checks that apply to every tool are in `tests/unit/security-audit.test.ts` and `tests/e2e-workspace/security-privacy.spec.ts`; results of the Prompt 20 audit are in TESTING.md §25.

## 9. Vulnerability reporting
`/.well-known/security.txt` (RFC 9116, `src/pages/.well-known/security.txt.ts`) names `security@codedatatools.com`, chosen by the founder on 2026-12-22. `Expires` is set 360 days after each build, so the site must be deployed at least once a year. The mailbox must receive mail before launch (DEPLOYMENT.md §10).
