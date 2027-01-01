# Design System & Approved UI

Authoritative for: visual tokens, component appearance and approved screen behaviour. Google Stitch is the visual source of truth; this document records what was retrieved from it and how it maps to production.

**Provenance legend** — every value is tagged:
- **[R]** Retrieved verbatim from Stitch (design-system spec or screen HTML/Tailwind config).
- **[I]** Inferred from retrieved HTML (not stated in the spec).
- **[P]** Proposed implementation decision (not in Stitch; needs no visual change or is flagged for approval).

## 1. Source

| Item | Value |
|---|---|
| Stitch project | **CodeDataTools**, ID `5490626456366120637` (DESIGN_V2, private) |
| Design system asset | "CodeDataTools — Design System", canvas node `node_16886172528096308947` |
| Retrieved | 2026-12-15, read-only via Stitch MCP (`get_project`, `list_screens`, `list_design_systems`, `download_file`) |
| Screenshots | Stitch MCP returns none. **Founder-exported PNGs of all 12 screens are in `design/mockups/`** (Prompt 04) and are the visual reference for fidelity checks. |
| Logo source (squares at 95% in production, ADR-065) | **`design/brand-assets/logo-original.svg`** (founder-supplied, sha256 `73824f22…bff2`, never modified). 1536×768 lockup: path 0 = opaque white background, paths 1–7 = symbol (6 × `#111827` + 1 × `#05FCC0`), paths 8–28 = wordmark letters with counters drawn as **white-filled paths** (not cut-outs). Contains a C2PA metadata block. Symbol paths 1–7 are byte-identical to the logo embedded in Stitch HTML. |
| Production brand assets | `public/brand/tab-icon-light.svg`, `tab-icon-dark.svg` (favicons), `apple-touch-icon.png` (180×180, white background), `search-icon.png` (192×192) and `public/favicon.ico` (search engines), `src/brand/logo-paths.ts` (inline logo) — all drawn by `scripts/build-brand-assets.mjs`; verified by `tests/unit/brand-assets.test.ts`. Header and footer use the symbol and the lettering of the original, whose counters are holes (even-odd rule). |

### 1.1 Screen register

| # | Screen | Stitch screen ID | Canvas size | Production route / state |
|---|---|---|---|---|
| 1 | Homepage (Desktop) | `node_14279233152534409455` | 1280×2063 | `/` |
| 2 | Homepage (Mobile) | `node_3170092918820020863` | 390×1945 | `/` <768px |
| 3 | Homepage (Dark Mode) | `node_14290224110010453817` | 1280×2063 | `/` theme=dark |
| 4 | All Tools Directory | `node_9426884251051734035` | 1280×1349 | `/tools` |
| 5 | Global Search Command Palette | `node_11052842762862552438` | 1280×1024 | overlay on any page |
| 6 | JSON Tools Category | `node_5497388497114463433` | 1280×1374 | `/json-tools` |
| 7 | JSON Minifier — Desktop | `node_621262459835112865` | 1280×2870 | `/json-minifier` state=valid |
| 8 | JSON Minifier — Mobile | `node_4526945428655243312` | 390×3407 | `/json-minifier` <768px |
| 9 | JSON Minifier — Dark Mode | `node_17202854815209250009` | 1280×2870 | theme=dark |
| 10 | JSON Minifier — Empty Input | `node_10549596380085190872` | 1280×2872 | state=empty |
| 11 | JSON Minifier — Invalid Input | `node_1017903941823849720` | 1280×2941 | state=invalid |
| 12 | JSON Minifier — "Ad-Free State" (canvas label) / "Ad-Unavailable State" (HTML title) | `node_17140102490084504978` | 1280×2710 | ad slot state=unavailable — **a component state, not a route or plan** |

## 2. Design principles [R]
Technical minimalism: 1px structural borders, neutral surfaces, monospace workspaces, restrained mint brand accent, blue for interaction. **Explicitly excluded:** gradients, glassmorphism/backdrop blur, decorative illustrations, oversized heroes, repetitive promotional messaging.

## 3. Tokens

### 3.0 Implementation (Prompt 04)
Single source: `src/styles/global.css`. Colour tokens are `--cdt-*` custom properties defined once with `light-dark(light, dark)` and exposed to Tailwind as `--color-*` (utilities `bg-surface`, `text-on-surface-secondary`, `border-border-input`, …). Theme follows `color-scheme`: light by default, `.dark` on `<html>` when the visitor switches (ADR-064). **Do not use `dark:` variants in components.** Additional implementation tokens: `border-input`, `success-fg`/`error-fg`/`warning-fg` (status text/icons), `shadow-overlay`, `radius-base` (= Stitch DEFAULT 6px), containers `max-w-tool` 1440 / `max-w-article` 896. Primitives: `src/components/ui/` (Button, IconButton, TextLink, TextInput, Select, Checkbox, Badge, Card, Separator, Container, SectionHeading, StatusMessage, Icon, BrandLogo); class recipes in `variants.ts`.

### 3.1 Colour [R]
Production uses semantic CSS variables (see §3.0). Stitch class → production class: drop the `light-`/`dark-` prefix (`bg-light-surface dark:bg-dark-surface` → `bg-surface`). Values below are as retrieved; corrected values are listed in §6.1 "Prompt 04 corrections" and are what `global.css` uses.

| Token | Light | Dark | Use |
|---|---|---|---|
| `primary` | `#2563EB` | `#60A5FA` | Primary buttons, links, focus ring, active nav |
| `on-primary` | `#FFFFFF` | `#0B0F14` | Text on primary |
| `primary-hover` (Stitch `accent-hover`) | `#1D4ED8` | **[P]** `#93C5FD` — not specified in Stitch; needs approval | Primary hover |
| `primary-container` | `#EEF0FF` | `#172554` | Selected palette row |
| `on-primary-container` | `#002A78` | `#DBEAFE` | |
| `surface` | `#FFFFFF` | `#0B0F14` | Page canvas |
| `on-surface` | `#111827` | `#F1F5F9` | Body text |
| `surface-secondary` | `#F8FAFC` | `#111827` | Footer, toolbars, secondary cards |
| `on-surface-secondary` | `#64748B` | `#94A3B8` | Secondary text |
| `surface-muted` | `#F1F5F9` | `#1E293B` | Muted fills, badges |
| `on-surface-muted` | `#627188` | `#94A3B8` | Muted text, metadata |
| `editor` / `on-editor` | `#FFFFFF` / `#111827` | `#0D1117` / `#F1F5F9` | Code editors |
| `border` / `border-strong` | `#E2E8F0` / `#CBD5E1` | `#263244` / `#334155` | Structure |
| `success` / `error` / `warning` | `#15803D` / `#DC2626` / `#D97706` | same (dark tones not separately specified) | Status (always with icon + text) |
| `success-container` / `on-` | `#F0FDF4` / `#14532D` | `#052E16` / `#BBF7D0` | Valid badge |
| `error-container` / `on-` | `#FEF2F2` / `#7F1D1D` | `#450A0A` / `#FECACA` | Error banner |
| `warning-container` / `on-` | `#FFFBEB` / `#78350F` | `#451A03` / `#FDE68A` | Warning badge |
| `brand-mint` | `#10B981` | same | Sparse brand accents (not the logo — see §3.7) |

### 3.2 Typography [R]
Families: **Inter** (UI, headings, prose), **JetBrains Mono** (code, kbd, byte stats with `tabular-nums`).

| Token | Size / line-height | Weight | Letter-spacing |
|---|---|---|---|
| headline-lg | 30 / 36 px | 600 | −0.02em |
| headline-lg-mobile | 24 / 30 px | 600 | −0.02em |
| headline-md | 22 / 28 px | 600 | −0.015em |
| title-lg | 18 / 24 px | 600 | −0.01em |
| title-md | 15 / 22 px | 600 | −0.005em |
| body-lg | 16 / 26 px | 400 | 0 |
| body-md | 15 / 22 px | 400 | 0 |
| body-sm | 14 / 20 px | 400 | 0 |
| label-lg | 14 / 20 px | 500 | 0 |
| label-md | 13 / 18 px | 500 | 0 |
| label-sm | 12 / 16 px | 500 | 0.01em |
| mono-md | 13 / 20 px | 400 | 0 |
| mono-sm | 12 / 18 px | 400 | 0 |

`body-lg` is not from Stitch. The founder asked for it on 2026-12-22 for the long text of `/privacy` and `/terms`; nothing else uses it.

Sizes are listed in px at the browser's default text size and written in `rem`, so they follow the text size a reader sets in the browser (agent default, 2026-12-23). Spacing, control heights and the logo stay in px. Every page must fit a 390px screen with text at 200%.

Font loading [P]: self-host subsetted WOFF2 (Latin) for Inter 400/500/600 and JetBrains Mono 400; `font-display: swap`; preload Inter 400/600 only; size-adjusted fallback (`size-adjust`/`ascent-override`) to minimise CLS. Stitch loads Google Fonts CSS (render-blocking third-party request) — not used in production.

### 3.3 Spacing [R]
`xs 4 · sm 8 · md 12 · lg 16 · xl 24 · 2xl 32 · 3xl 48 · 4xl 64` (px). Strict 4/8 scale.

### 3.4 Radius [R]
`sm 4 · DEFAULT 6 · md 8 · lg 12 · full 9999` (px). Interactive containers 6–8, micro-elements 4.

### 3.5 Elevation [R]
Flat: borders + tonal shift, no shadows on cards/editors/toolbars. Floating surfaces only (command palette, menus, tooltips, toasts): light `0 4px 16px rgba(15,23,42,.08)`, dark `0 4px 20px rgba(0,0,0,.45)`, always with 1px border.
**Deviation in Stitch HTML [I]:** homepage uses Tailwind `shadow-lg`, palette `shadow-xl`. Production uses the spec values (RISKS.md D5).

### 3.6 Motion [R]
`state-change` 100 ms ease-out; `surface-enter` 150 ms `cubic-bezier(0.2,0,0,1)`; `surface-exit` 120 ms `cubic-bezier(0.3,0,1,1)`. All motion disabled under `prefers-reduced-motion: reduce`.

### 3.7 Brand logo
The founder supplied the logo and asked on 2026-12-24 for a clearer version, because its gaps were half a pixel wide in the header and blur (ADR-065).

- Symbol: a 3×3 grid of rounded tiles with a mint centre. Two pairs are joined at a corner: left-middle with bottom-centre, and top-centre with right-middle.
- The symbol is the original artwork with every square at 95% of its size, so the gaps are about 1.3 of 32 units. It is 32 px in the page, and is also used in the phone icon and the sharing images.
- Colours: outer tiles and lettering `#111827` in light mode and `#FFFFFF` in dark mode, centre `#05FCC0` in both. Transparent background.
- Lockup (header and footer): symbol, 8 px gap, the lettering of the original file at 162×16 px (124 px wide below 360 px). The name is also there as hidden text. The header draws the lettering and the footer reuses it.
- Favicons: the same artwork with the squares at 85%, placed so that at 16 px a square is 4 px and a gap 1 px, on whole pixels (ADR-067). The whole icon is 14 of 16 px wide; light/dark via `media="(prefers-color-scheme: …)"` [R]. Plus a 180 px `apple-touch-icon.png`, and the light tab icon on white as `search-icon.png` and `/favicon.ico` for search engines (ADR-088). Sharing image: §3.8.
- The centre `#05FCC0` is not the token `brand-mint #10B981` [R both]; RISKS.md D6.

### 3.8 Social sharing images [P]
All are 1200×630 PNGs in the light theme, drawn by `scripts/build-og-image.mjs` from the tokens in `global.css` (ADR-076). Each shows the logo, the domain and a screenshot of a real tool result on a plain background, without glow, gradients or drawn shapes. Draw them with `pnpm build && pnpm preview` and then:

- **Site-wide:** `--site http://localhost:4321` writes `public/brand/sharing/site.png`, for every page without a category (home, All Tools, the guides index, information pages). It says "Free online tools for code, text and data" and shows the JSON Formatter.
- **Per category:** `--categories http://localhost:4321` writes `public/brand/sharing/<category-id>.png`, for the category page and its tools, with the name and short description from the registry. Redraw it when one of them changes, and add an entry to `CAPTURES` for a new category.
- **Per guide:** `--guides http://localhost:4321` writes `public/brand/sharing/guides/<slug>.png` with the guide's title. Redraw it when a title changes, and add an entry to `GUIDE_CAPTURES` for a new guide; `check:seo` fails if a guide has no picture.

Add `--only <id or slug>` to the last two for one picture.

If a picture changes after launch, give the file a new name, because social networks and our own headers cache it by address.

### 3.9 Tool pictures [founder choice 2026-12-26, ADR-105]
Every tool has a drawn picture (56 px in the homepage picks, 24 px in lists of tools). `node scripts/build-tool-pictures.mjs` writes all of them into `src/icons/tool-pictures.svg`; `ToolPicture.astro` shows one at 56 px (48 px below 768 px).

- A picture says what goes in and what comes out: a red sheet is a PDF, a green frame with hills a picture, blue braces JSON, an orange table CSV. Two sheets, the source pale and the result in front, are a conversion. A round sign in the corner adds an action (check, search, lock, turn).
- Colours: PDF red, images green, JSON blue, tables orange, text and encoding purple, HTML and CSS pink, the rest teal. Black parts and gaps follow the theme. No gradients, no shadows, no outlines around the picture.
- Letters are outlines from `design/tool-pictures/letters.json`, because a page's fonts do not reach an SVG file.
- A new tool needs an entry in `PICTURES`; a unit test fails without it.

## 4. Layout & responsive behaviour

| Item | Value | Tag |
|---|---|---|
| Max width — every page, header, footer | 1440 px, one left edge (ADR-077) | [R]/[P] |
| Max width — running text | 896 px, left-aligned | [I] |
| Header height desktop / mobile | 60 px / 56 px | [R] / [I] |
| Page gutter | 16 px (<1024) / 24 px (≥1024) (`px-lg lg:px-xl`) | [I] |
| Breakpoints | Tailwind defaults `sm 640 · md 768 · lg 1024 · xl 1280` | [I] — spec names 390/768/1280/1440 widths only |
| Desktop editors | 50/50 split with keyboard-operable resize separator (25–75 %) at ≥1024 | [R]/[I] |
| Mobile editors | Input/Output tabs, never side-by-side | [R] |
| Tool lists | rows with a line between them, in as many 336 px columns as fit (ADR-077) | [P] |
| Horizontal page scroll | Forbidden; editors scroll internally | [R] |

**Tablet (768–1023 px): no mockup exists** [missing]. Default [P]: desktop header collapses to mobile header below `md`; editors use tabs below `lg`; directory 2 columns.

## 5. Components

Retrieved Stitch component sheets [R]: Badge (numeric, status, success, error, warning, dot), Button (primary, disabled, secondary/tertiary, icon, with-icon), Card (outlined, action, interactive), Input Field (text, search), Logo (horizontal light/dark, footer light/dark, icon), Tabs (horizontal, with icon).

### 5.0 Page rules for new tools and guides [ADR-077, founder 2026-12-24]
The founder asked for one consistent design on all pages and for nothing that looks generated. These rules apply to every new page; mock-up details in §8a–8c that say otherwise are history.

1. **One left edge.** Content starts where the header logo starts. Use `Container` without a width; limit running text with `max-w-article`. Never centre a narrow column. The top of the homepage is the one exception (ADR-107).
2. **Lists are rows.** Use `ToolList` and `GuideList`. No card grids, tiles, count badges or decorative icons. A tool's own picture (§3.9) stands beside its name on the homepage, in tool rows and under "Related tools", without boxes (ADR-116).
3. **Borders mark things you can use** (the workspace, a field, a code sample). Don't put text into a bordered box, and never a box into a box.
4. **Every element needs a visitor who would miss it.** Don't add panels, chips, toggles, sort orders or repeated links because there is room.
5. **Text beside, not after.** Related tools and guides go through `ToolDocumentation` or the guide layout, which put them into the aside. Don't build another "related" block.
6. **Sentence case** for headings, buttons and labels ("Format and optimize", "Copy output"). Product names and page H1s keep their capitals.
7. **Say it once.** Totals, the privacy line and limits stand in one place per page.
8. **Labels are words of the visitor.** Not the name of a browser API, algorithm class or error code, unless the visitor chooses between them (SHA-256, UUID v7).
9. **Dates** are written "December 23, 2026" (`longDate`).
10. Colours, spacing and type come from the tokens in §3. A new visual pattern needs an ADR.

11. **Messages say what happened and what to do**, in the words of a colleague: "A key has no value before the closing brace." No parser vocabulary, no reassurance ("safe", "securely"), no praise.

A new tool or guide that uses `ToolLayout` or the guide route follows 1, 2, 5 and 9 without further work.

### 5.1 Header
Desktop [R screens 1,4,6,7]: logo · primary nav (All Tools, Categories, Guides) · search field with `⌘K` hint (opens palette) · Favorites · Recently Used · theme toggle. Sticky, 1px bottom border.
Mobile [R screens 2,8]: logo · search icon button · theme toggle · menu button → drawer (All Tools, Categories, Guides, Favorites). As built: All Tools, Guides, Favorites, Recently Used; from 768 to 1023 px the last two are icon buttons in the header. On screens up to 480 px high (a phone held sideways) the header is not sticky, and the shortcut hint needs a mouse (`pointer: fine`).
**One shared component** [P]. Resolve inconsistencies (§8): placeholder text = `Search tools...`; nav `aria-label="Primary"`.
`⌘K` hint shows `Ctrl K` on non-Apple platforms [P].

### 5.2 Footer
Desktop [R home/minifier/category]: brand column + description · Featured Tools · Categories · Resources · Legal; bottom row © + secondary links. Mobile [R]: 2-column condensed.
**One shared component with responsive layout** [P]; All Tools screen's variant footer (with "Status" link) is not adopted. Links rendered from registry/featured flags; placeholder `https://github.com` link removed unless a real repo URL exists.

### 5.3 Buttons [R]
Primary: `bg-primary text-on-primary rounded px-lg py-sm label-lg`, hover `primary-hover`, focus-visible 2px ring `primary` + 2px offset, disabled state per sheet. Secondary: surface + border. Icon buttons: 32×32 (`w-2xl h-2xl`) [I] — **below the 44×44 recommended target; WCAG 2.2 AA (2.5.8) requires ≥24×24, satisfied.** [P] keep 32 px visual, ensure ≥24 px hit area and spacing.
**Touch devices** (founder asked for a mobile pass, 2026-12-23) [P]: with `pointer: coarse`, controls grow from 32 to 40 px and main buttons, tabs and fields from 36 to 44 px. Use `min-h-control` / `min-h-control-md` (`--cdt-control*` in `global.css`), not fixed heights. Fields have 16 px text there, and the code editor on iOS only, because iOS zooms the page when a focused field has smaller text.
Toolbar menus (`Disclosure`) move back into the viewport when a wrapped toolbar puts them near an edge, and close on a press outside.
**Toolbars:** a long panel name is shortened with an ellipsis before a button moves to a second row. In a panel narrower than 44rem (from 1024 px) Clear, History, Wrap, Find and Expand show only their icon, with the name as tooltip and accessible name (`compact` on `ToolbarButton`, `@container` on the panel). Below 640 px, Copy in generated lists and the side name in the diff tools' buttons are icon-only or shortened the same way.
Labels are a verb and a noun in sentence case ("Minify JSON", "Convert case", "Copy output").

### 5.4 Tool and guide lists [ADR-077; replaces the cards of the mock-ups]
Rows, not cards: `ToolList.astro` (picture, name, one line, star) and `GuideList.astro` (title and one line side by side from 768 px). The whole row opens the link (`.cdt-row-link`), the star is a sibling. No other icons, counts or badges in the rows. See §5.0.

### 5.5 Command palette [R screen 5]
Dialog max-width 672 px (`max-w-2xl`), top offset 64 px, `rounded-lg`, border-strong, floating shadow (§3.5). Sections: Tools, Categories; with an empty query Recently used and Favorites, with "Clear history" and "Clear favorites" below the list (ADR-077; the Privacy Policy names these buttons). Row: icon, name, description, matched alias highlighted (`<mark>`), category label; selected row `primary-container`. Footer: `↑↓ Navigate · ↵ Open tool · Esc Close`.
Production a11y pattern [P]: WAI-ARIA combobox with listbox (`role="combobox"`, `aria-controls`, `aria-activedescendant`), focus trapped in dialog, returns focus to trigger on close, `aria-live` result count. Stitch HTML's `role="option"` on `<a>` without combobox wiring is not used as-is.
"Recent searches" stores **query strings typed into the palette** — these are user input; [P] do **not** persist them in v1 (privacy: queries could contain pasted data). Show recently used *tools* instead. Needs design confirmation (RISKS.md D7).

The homepage also takes a file dropped anywhere on it and a pasted text (ADR-103, ADR-105); an outline in `primary` appears around its first section while a file is dragged. In the dialog, the file name or "Pasted text" is a chip with a cross, followed by the usual rows. The large search of the homepage opens the same dialog (ADR-107).

### 5.5a Homepage [founder choice 2026-12-26, ADR-105 and ADR-107]
The order is search, then browse. H1 at 46 px (32 px below 768 px), one line of text, a search of up to 640 px (56 px high, 64 px from 768 px), all centred (ADR-112). The search of the header appears once this one has scrolled away. Then ten tabs in a row that scrolls sideways when it does not fit; the chosen one has a 3 px line below. Below them, 20 tools chosen by hand: picture, name at 17 px, one short line, in four columns (three from 1024 px, two from 640 px, one on phones, where the picks stop at ten), without boxes; a row is tinted on hover. Then all tools by category: one disclosure for each, with its number of tools, the tools in up to four columns with a 24 px picture, and a link to the category page. The categories are open from 768 px and closed below. Then four guides.

### 5.6 Tool workspace (desktop) [R screens 7, 9–12]
Order: breadcrumb → H1 + short description + Favorite + Share → action bar (Minify JSON primary, Update as you type switch, options as in §5.6a) → [error banner if invalid] → editors (Input: toolbar Paste/Upload/Sample/Clear/Wrap/more, line numbers; resize separator; Output: "Read-only" badge, Copy, Download, Wrap, Expand) → status bar → local-processing note → ad slot → related tools → documentation article.
- Status bar (ADR-080): badge (Ready, or the state in words) · `Input` and `Output` size · cursor `Ln, Col`. A value appears when it says something: no zeros, `Saved` only in the minifiers, the measured time only from one second.
- Error banner [R screen 11]: `role="alert"`, error-container, "Syntax error at Line 6, Column 18 — Trailing comma", explanation, actions **Jump to Line 6, Col 18** and **Remove trailing comma (with undo)**.
- Empty state: "Ready", editor placeholder.
- Share [R button present]: **[P] shares the page URL only (Web Share API / copy link), never input**. Must be confirmed (RISKS.md D8).

The result updates as you type until the visitor turns that off; the diff tools wait for the button (ADR-080, replaces the manual start of D4). Input wrap off, output wrap on, line numbers on. Only an explicit choice is remembered. Preserve Unicode and escapes exactly.

**Height (ADR-116).** From 1024 px the editors take their height from the screen (`.cdt-editor-h`, `.cdt-compare-h` in `global.css`), so that the card with its status bar fits a 1366 × 650 laptop. A new workspace uses these classes, and `WorkspaceHost.astro` reserves the same height.

### 5.6a Tool options and the joined card [founder-approved 2026-12-24, ADR-061]
Replaces the Options disclosure of §5.6 and §5.7. The mockups do not show this.
- **One card.** Action bar, options, messages, editors and status bar are one bordered card (`.cdt-card`) with hairlines between them. The editors meet at one line with a grip for resizing.
- **Wide screen, text tools with four or more options (≥1024 px, ADR-119) and generators with three or more:** a 264 px panel right of the editors. Dropdowns and fields come first, then the switches, each with its explanation in view. "Hide settings" in the action bar gives the editors the full width; the same button brings the panel back and keeps focus.
- **One or two options, or a screen of 1024–1279 px:** one row under the action bar. The explanation opens from an info button on hover, focus or tap, and closes with Escape.
- **Below 1024 px:** a Settings row above the editor shows the current choices and opens a sheet from the bottom (native `<dialog>`). It holds the Update as you type switch, every option with its explanation, and Reset options.
- **Controls.** Yes/no options are switches (a real checkbox, drawn by `.cdt-switch`). Dropdowns are native selects (`Select` in `OptionsBar.tsx`).
- **Reset options** restores the defaults and keeps the input. Clearing the input together with its undo history is "Clear all and history" in the History menu.
- **Labels** have three words or fewer where possible. The rest goes in `hint`, one sentence.

**Image tools and the diagram [founder-approved 2026-12-27, ADR-111]**
- **One card, nothing jumps** (founder, 2026-12-27). Panels are joined by a hairline, never a gap, and settings keep their place when input arrives.
- **Text tools (`ToolWorkspace`)** with four or more settings show them in the 264 px side panel from 1024 px, and the two editors share the rest equally; the chart and diagram views are then no taller than the screen (ADR-119). With fewer settings they share the top row with "Update as you type" and the run button; the run button comes first and is primary once there is input. Result actions (Copy, Download, More) appear with the result, and an empty output explains what to do. Secondary actions live in the Edit (input) and More (output) menus. JSON Formatter has a Text | Tree switch.
- **Main controls stay above the fold** of a 1366 × 650 window: Paste, Open a file and Sample sit in the input header; an empty image tool has its button in the drop box, and a finished one has the result and Download above the picture.
- **Image tools** replace the action bar and options panel with a stage (drop box, preview, file list) and a 320 px side column from 1024 px: result in words, main button, other actions, settings. The column is there before any image is added. Below 1024 px it follows the stage and settings open in the sheet. Choices that need explaining are radio cards (`.cdt-choice`). On phones, Image Compressor shows its four cards on the page.
- **PDF, video, GIF and audio tools (ADR-113)** use the same card through `FileStudio.tsx`: the result in words and the one main button on top, the file or its pages below, settings or tools in the right column with and without a file. The column stays in view beside a long list of pages. A tool without settings has one column. Below 1024 px the settings and the other buttons stand between the result and the pages, because a PDF can have hundreds; one to four settings that belong to the job (times, sizes) are on the page instead of in the sheet.
- **JSON Visualizer:** dotted canvas with a search box and zoom controls on it, downloads under "Save picture", "Hide data" for a full-width drawing on wide screens. The drawing is shrunk to fit on first view only from 640 px of canvas.

**One screen [founder 2026-12-30, ADR-122].** Where this differs from the lines above, it wins.
- On a window of 1366 × 637 (a laptop at 100 %) every control of a tool is in view, before and after the sample. Only a list of results may go on below. `laptop-fit.spec.ts` checks every published tool.
- **Head:** H1 and description share one line from 1024 px. The H1 stays a heading of its own and the largest text.
- **Own value first.** A setting that people come to type (`isMain`) is a large field at the top, with common values as buttons below it. Ready-made choices follow.
- **Image and PDF tools:** Try a sample and Clear on top; Download with "Choose another …" beside it; Open in another tool below, across the whole column. Next to a finished file its row is one line.
- **Button colours** (`variants.ts`): the main action is filled, Open in is tinted blue (`tonal`), Sample gray (`neutral`), Clear red (`danger`).
- **Many settings** are split into tabs (`tab`), and kinds of drawing are buttons with a picture. Short choices are buttons (`buttons`), not dropdowns. A choice with a `hint` explains itself on hover and focus.
- **Hide settings** exists wherever a side panel takes width from a result. A chart is then drawn again for the wider space; its downloads keep the chosen shape.

**Big screens [founder 2026-12-31, ADR-123].** From 1024 × 840 px explanations of settings are in view. Clear follows the settings; the room below is a list of next tools (`NextTools`), never a hole. `big-screen.spec.ts` measures it.

**One look for empty and filled tools [founder 2026-12-31, ADR-124].**
- **Empty:** hint, main button with "Try a sample" beside it, privacy line 16 px below. Every file tool has the same height and the button in the same place (`calm-layout.spec.ts`).
- **Settings panel:** 320 px, with a fixed head that holds "Settings", Reset and Hide, so nothing below moves when a value changes.
- **Lists of images:** a dashed "Drop more images here" row stays below the list. On phones the row with Add images and Download is sticky, and list rows have no padding of their own.
- **Outlines** of buttons and fields use `border-input`, also for `neutral` buttons and the common values.
- **Homepage:** six tools per category with "Show all", PDF and images first, "Your tools" for returning visitors, the privacy strip with three steps to check it.

**Answer first [founder 2027-01-01, ADR-127].** Form tools show the answer large beside the fields. Text-to-document tools show the text and the result side by side. At 1366 × 637 the main value or picture is in view.

### 5.6b Compared documents [founder-approved 2026-12-24, ADR-068]
- After **Compare** the result takes the place of the editors. **Edit** brings them back.
- Every kind of difference has a sign, a row color and a filter: `−` only in left (error), `+` only in right (success), `T` type changed (primary), `~` value changed (warning). The changed part of a line has a stronger mark, underlined in forced colors.
- A line missing on one side leaves a striped gap (`bg-diff-gap`). From 1024 px two columns face each other. Below that there is one column, with the old line above the new one, marked `→`.
- The current difference has a 2 px primary outline. An out-of-date result turns gray and shows the badge.

Up and down arrow keys step through the differences while the result is on the screen. Editors, fields and dropdowns keep their arrows. The shortcut is written beside the step buttons on wide screens with a mouse.

### 5.6c Find and folding in editors [founder-approved 2026-12-24, ADR-070]
- **Find** sits in the panel toolbar and opens a bar at the top of the editor. `Ctrl`/`⌘`+`F` does the same while the editor has focus, `Escape` closes it and returns the focus.
- The fold column shows `▾` and `▸` next to the line numbers. A folded section shows `…`, which opens it again.

### 5.6d Open in [founder-approved 2026-12-24, ADR-073]
- **Open in** follows Copy and Download in the output toolbar: a menu with related tools first and Text Diff last. The editors keep their place on the screen while the tool changes.
- Image and PDF tools show the same menu after Download once there is a file (ADR-102). On phones, Sample then makes room for it.
- The next tool says where the text came from. The main action has the focus, or the empty right editor in the diff tools.

### 5.6e Browser extension [founder-approved mockups 2026-12-25, ADR-100]
- **Popup**, 480×560 px: the search of §5.5 with a 52 px search row and a 44 px footer with the settings button. Before anything is typed it shows recently used tools and favorites, topped up with featured tools to six rows. Settings are a page of at most 640 px, with lines between the sections. Both use the site's colours and are light by default.
- **On the tool page**, one line above the editors says "Filled in from the text you selected." with Clear, or, with a warning icon, that the text could not be read. No box, because JWT Decoder already has one.

### 5.7 Tool workspace (mobile) [R screen 8]
Header → breadcrumb → H1 + favorite → action row (Minify JSON, Copy, Download) → Input/Output tabs → Settings row (§5.6a) → editor with compact toolbar → stats → local note → ad (320×100 label) → related tools → full documentation (same as desktop, not shortened) → footer.
Gaps vs. spec [I]: no line numbers, no error banner, no stale state, no processing state, menu button has no drawer, actions not pinned outside the virtual keyboard region (spec §8 requires pinning). [P] Use a sticky bottom action bar for Minify/Copy when an editor is focused; requires design confirmation.

### 5.8 Processing, stale, large-file states — **not designed** [missing]
[P] Processing: status badge "Processing… n %" with determinate `<progress>` when byte progress is known, **Cancel** button (secondary), editors remain usable; output area keeps previous result without colour + "Out of date". Stale: greyscale output [P] (60 % opacity failed the 4.5:1 text contrast, Prompt 22), label "Output is out of date — press Minify JSON", Copy/Download disabled with `aria-disabled` + tooltip text. Large file warning: warning badge "Large file (18.4 MB)" exists in component sheet [R].

### 5.9 Advertisement slot [R screens 7–11; 12 shows absence]
Placement: directly below the complete workspace (after status/local note), never between editors, inside toolbars, in error banners, or styled like Copy/Download.
Visual [R]: dashed border, `surface-secondary`, label "Advertisement", `min-h-24` (96 px) desktop leaderboard 728×90 responsive; mobile labelled 320×100.
States [P]: `disabled` (renders nothing) · `consent-pending` / `loading` (reserved box, "Advertisement" label) · `filled` · `unfilled` (keep reserved height to avoid CLS, or collapse only if the decision is known before render) · `unavailable-known-at-render` = omitted entirely (screen 12).
Mobile reservation must match the served size: 320×100 needs ≥100 px, but `min-h-24` is 96 px [I] → fix to ≥100 px [P].

### 5.10 Documentation article [R]
Sections in order (`ToolDocumentation.astro`): definition · steps · examples (input and output side by side from 768 px, output and sizes computed at build time) · options (when present) · the page's own Markdown sections · "All messages and what they mean" (`<details data-messages>`, all codes in the initial HTML with readable names from `messageName`) · frequently asked questions · References. Definition and steps stay in view. Three closed `<details class="cdt-more">` hold the examples; options, Markdown sections and messages; and the questions (ADR-117). Related tools and Guides stand beside the text from 1024 px and below it on narrower screens. Text is at most 896 px wide (`max-w-article`); `.cdt-prose` uses `line-height: 1.65`, surfaced inline `<code>` and spaced lists. Content standard: AEO.md.

### 5.10a Privacy Policy and Terms [P]
`LegalPage.astro`: H1, introduction, facts row (effective date, domain), then numbered sections (max 760 px, `body-lg`) beside a contents list that is sticky from `lg` and has two columns between `sm` and `lg`. CSS alone marks the current section (`scroll-target-group`, `:target-current`); browsers without it show plain links. Tables sit in `.cdt-table-scroll`, a focusable named region that scrolls inside the page (table min-width 680 px). A section heading whose own ID differs from the one used before 2026-12-22 contains an empty `<span id>` with the old ID, so old links keep working.

### 5.11 Directory & category [R screens 4, 6]
Directory: H1, one sentence with the total (the only place where it stands), a text filter and "Favorites only". While a filter is active, "X of N" stands beside it. Category names link to the category pages. No sorting, view toggle, category select or jump list (ADR-077).
Category: breadcrumb, H1, an introduction in plain words, tool rows (under `h2` task headings in sentence case when the category has groups), optional advice on choosing a tool from `src/content/categories/<id>.md` (at most 896px), guides, and one "See also" line with related categories. No counts.

## 6. Accessibility specifications

### 6.1 Contrast (computed 2026-12-15 from retrieved tokens, WCAG 2.x formula)

| Pair | Ratio | Normal-text AA (4.5) |
|---|---|---|
| light on-surface-muted / surface | 4.96 | pass |
| light on-surface-muted / surface-secondary | 4.74 | pass |
| light on-surface-muted / surface-muted | 4.52 | pass (marginal) |
| light on-surface-secondary / surface-secondary | 4.55 | pass (marginal) |
| **light on-surface-secondary / surface-muted** | **4.34** | **fail** — avoid this pairing or darken text |
| light primary / surface | 5.17 | pass |
| light on-primary / primary | 5.17 | pass |
| light primary / surface-secondary | 4.94 | pass |
| dark on-surface-muted / surface-muted | 5.71 | pass |
| dark primary / surface | 7.56 | pass |
| light error / surface | 4.83 | pass |
| **warning `#D97706` as text on white** | **3.19** | **fail** — use only as icon/large text; text uses `on-warning-container` |
| **border `#E2E8F0` on white (non-text, 3:1 needed for input boundaries)** | **1.23** | **fail for form-field boundaries** |
| **border-strong `#CBD5E1` on white** | **1.48** | **fail** |
| dark border on surface | 1.48 | fail for input boundaries |

#### Prompt 04 corrections (founder-approved; verified by `tests/unit/design-tokens.test.ts`, 74 pair×theme checks)
| Token | Retrieved | Implemented | Result |
|---|---|---|---|
| `on-surface-secondary` (light) | `#64748B` (4.34:1 on surface-muted) | `#5F6F86` [C] | 4.67–5.12:1 on all surfaces |
| `border-input` (new, form-control boundary) | `#CBD5E1` / `#334155` used in Stitch inputs | light `#768599`, dark `#7C8BA3` [C] (brighter since ADR-124) | ≥3.43:1 / ≥3.07:1 on all surfaces incl. editor |
| `warning-fg` (new, warning text/icons) | `#D97706` (3.19:1 as text) | light `#B45309`, dark `#FBBF24` [C] | ≥4.58:1 / ≥8.76:1 |
| `error-fg` (new) | `#DC2626` (4.41:1 on surface-muted; 3.03–3.98:1 in dark) | light `#B91C1C`, dark `#F87171` [C] | ≥5.91:1 / ≥5.29:1 |
| `success-fg` (new) | `#15803D` (2.92–3.83:1 in dark) | light `#15803D` [R], dark `#4ADE80` [C] | ≥4.58:1 / ≥8.40:1 |
| `primary-hover` (dark) | not specified | `#93C5FD` [P] (D12) | on-primary 10.66:1 |
| Decorative `border`, `border-strong` | as retrieved | unchanged [R] | < 3:1 by design; never used for form controls (test enforces the distinction) |
Focus indicator: 2px `primary` outline + 2px offset on every focusable element (≥3:1 vs all surfaces, tested). Checkboxes use native rendering with `accent-color: primary`. Status tones always pair icon + text. Disabled controls use 60 % opacity (exempt from contrast requirements per WCAG 1.4.3).
**Not yet verifiable without a browser test harness (Prompt 07, Playwright):** focus-not-obscured with the real sticky header, 320 px reflow of real pages, touch-target measurements in layout. Primitives meet sizing rules by construction (icon buttons 32×32, checkbox rows ≥32 px tall).

### 6.2 Other requirements [P unless noted]
- Visible focus on every interactive element (2px `primary` ring) [R pattern].
- Target size ≥24×24 CSS px (WCAG 2.5.8).
- Status changes announced via a polite live region (valid/invalid/stats); errors via `role="alert"` [R for banner].
- Editors: labelled (`aria-label="Input JSON editor"` [R]); documented escape from Tab capture.
- Icons decorative (`aria-hidden`) with text labels; icon-only buttons have `aria-label` [R].
- Forced colors (Windows contrast themes): any state shown only by a background also needs system colours; the shared rules are in `global.css`.
- Status messages: use `StatusRegion` or `Announcer` (`parts.tsx`), so that the live region exists before its text.
- Skip link to main content on every page (missing in all Stitch screens).
- Mobile tabs follow WAI-ARIA tabs pattern with arrow keys (Stitch script lacks arrow keys).
- Heading hierarchy: one H1; directory tool names use `h3` under category `h2` (Stitch uses `h2` per card on /tools).
- Respect `prefers-reduced-motion`; no information by colour alone [R].
- **WCAG 2.4.11 Focus Not Obscured (AA, new in 2.2):** the sticky header and any sticky mobile action bar must not fully hide the focused element — use `scroll-padding-top`/`scroll-padding-bottom` equal to their heights, and test with keyboard navigation through long documentation.
- **WCAG 2.5.7 Dragging Movements (AA, new in 2.2):** the editor resize separator needs a non-drag single-pointer alternative (e.g. click-to-reset 50/50 and preset buttons), in addition to arrow-key support.
- **Reflow (1.4.10):** at 320 CSS px width the desktop layout must collapse to the mobile layout without horizontal page scroll; editors may scroll internally.
- Dark-mode contrast: computed pairs in §6.1 pass; any new dark token pairing must be checked the same way before use.

### 6.3 Automated vs manual verification
Automated (axe/Lighthouse) catches: missing labels/names, ARIA misuse, some contrast cases, landmark/heading structure. **Manual only:** keyboard flow and focus order, focus visibility and obscuring, screen-reader announcements (status, errors, palette, tabs), editor usability, drag alternatives, reflow/zoom, cognitive clarity of error messages. Passing automated checks is not WCAG conformance.

## 7. Using Stitch HTML in production — evaluation

| Concern | Finding in Stitch HTML [I] | Production approach |
|---|---|---|
| Styling runtime | Tailwind Play CDN + inline config | Compiled Tailwind v4 (ADR-003) |
| Icons | Material Symbols variable font, `display=block` | Inline SVG (ADR-005) |
| Fonts | Google Fonts CSS | Self-hosted WOFF2 (§3.2) |
| Logo | Base64 SVG duplicated in every header/footer/palette | One SVG component, `<svg>` inline or `<img src>` cached |
| Duplication | Each screen repeats header/footer/cards with drift | Shared Astro components |
| Links | Mixed mockup paths (`../json-minifier/JSONMinifier.html`) and real paths | Registry-generated URLs |
| Semantics | Mostly good (landmarks, breadcrumbs, labels, `<details>` FAQs); issues listed §6.2 | Fix per §6 |
| Scripts | Inline vanilla JS for tabs/drawer | Islands with tested behaviour |
| SEO | Meta present only on 4 "canonical" screens; state screens `noindex` correctly | SEO engine (SEO.md) |

Stitch markup is a layout/spacing reference; copy class lists only when they map to tokens.

## 8. Retrieved inconsistencies (do not "fix" in Stitch; resolved here)

| # | Inconsistency | Resolution |
|---|---|---|
| 1 | Tool count: spec badge "214 tools" vs screens "217 tools · 20 categories" | Counts from registry (ADR-017) |
| 2 | Header search placeholder differs per screen ("Quick search", "Search 217 tools…", "Search developer tools", "Search tools by name or task…") | Single `Search tools...` [P] |
| 3 | Nav aria-label "Primary navigation" vs "Main navigation" | `Primary` |
| 4 | Footer variants (All Tools differs; two mobile footers differ) | One responsive footer |
| 5 | Shadows `shadow-lg/xl` vs spec | Spec values |
| 6 | Screen 12 labelled "Ad-Free" vs "Ad-Unavailable" | Ad-unavailable component state |
| 7 | Category slugs `/encoding-decoding` (mockup) vs `/encoding-tools` (spec) | ADR-019 |
| 8 | Combined "Base64 Encoder & Decoder" card vs separate catalogue tools | ADR-016 (open) |
| 9 | Mockup tools absent from launch catalogue (ULID, SHA-256, HMAC, JSON Path/Schema, Image Compressor, Workflow Builder, …) | Only published registry tools are shown/linked |
| 10 | Status bar "Time: 0.3 ms" hardcoded in dark screen | Omit or measure (§5.6) |
| 11 | Mobile ad box 96 px vs 320×100 label | ≥100 px |
| 12 | Homepage H1 "Free Online Developer Tools" vs spec rule against "Free" messaging | Keep approved H1 (RISKS.md D3) |

## 8a. Prompt 08 implementation vs mockups (screens 1–4, 6)
Matched: hero H1/subtitle, quick-access chips, 3-column featured cards with icon/name/description, "All N tools →" link, 4-column category tiles (icon, mono count, name, description; 2 columns on mobile), category page H1 + mono count badge + intro + task-group headings + 4-column cards without icons + Related Categories chips with counts + Technical Guides list.
Intentional omissions until functional (Prompt 09): hero search field, Recently used, favorite stars, /tools filter/category/sort selects, favorites-only, grid/list toggle, category filter input. Omitted by policy: pagination (ADR-018), illustrative 217/20 counts, mockup-only tools/categories.
Differences: /tools groups by category (mockup shows a flat "Sort: Featured" list) — registry-driven grouping requested by Prompt 08; the homepage shows tabs with pictures (ADR-105), every tool as a text link under its category and four guides (ADR-076); group headings are `h2` (mockup `h3` under a hidden `h2`) to keep heading order valid. Pixel-level parity not claimed: comparison was visual (Playwright screenshots vs exported PNGs).

## 8b. Prompt 09 implementation vs mockups (screens 1–5)
Matched: palette layout (search icon, input, Esc chip, Tools/Categories groups, selected row in primary-container, alias shown underlined, category label right, keyboard-hint footer with logo); header search field with shortcut chip, Favorites, Recently Used; homepage hero search and Recently used row; /tools toolbar (filter, category select, sort select, favorites-only, grid/list), star toggles on cards.
Differences: palette shows only genuinely matching results (T34); "Recent searches" replaced by recently used tools (D7 default — typed queries are never stored); /tools sort options are Grouped / A–Z / Z–A (no "Featured" sort, no pagination); Favorites and Recently Used header buttons open the palette filtered to that list (no dedicated pages); Ctrl K shown on non-Apple platforms.

## 8c. Prompt 10 workspace fixture (screens 7–12)

The local comparison used the desktop, mobile, dark, empty, invalid and ad-free exports in `design/mockups/` and Chromium fixture screenshots. The desktop fixture places the status bar below the split editors, shows the error banner above them and leaves the ad marker below the workspace with zero height. At mobile widths it uses one editor at a time with Input and Output tabs.

The input toolbar wraps Undo, Redo and Wrap onto a second row at mobile width. The approved mockup has a compact toolbar and top-level Copy and Download actions. The fixture puts export actions in the output panel. Its normal editor height is 320 px below the desktop breakpoint and 420 px at desktop. The empty and invalid output placeholders also differ from the exports. The fixture uses generic labels, sample content and documentation. Compare the finished tool with the six exports during T2.9, including the toolbar, editor proportions, action placement and state-specific feedback. The ad-enabled designs and manual keyboard/screen-reader review remain open.

## 9. Missing designs (must not be invented without approval)
Tablet layouts · mobile dark mode · mobile invalid/stale/processing states · processing/cancel state (any size) · copy/download confirmation (toast) · mobile menu drawer on tool page · dark directory/category/palette · 404 page · guide page · legal pages · focus/hover states as visuals (classes exist) · apple-touch icon. Default proposals are marked [P] above and listed in TASKS.md T1.4a for design confirmation.

## Prompt 11 candidate comparison

Screens 7–12 were compared visually with Chromium desktop and mobile captures (`test-results/minifier-shots/`). Matched: secondary Share and Favorite header buttons, primary Minify + manual-first-use Auto-process + Options disclosure (`tune` icon + chevron), aligned input/output panel toolbars (`Read-only` badge, `History` Undo/Redo menu, desktop right-aligned export/wrap/expand controls), mobile Input/Output tabs with top-level Copy/Download, empty and invalid placeholders, error banner (`role="alert"`, Jump, undoable trailing-comma fix), `Data handling` anchor link opposite the local-processing notice, and structured documentation sections. Remaining intentional differences: inactive zero-height ad slot (Prompt 25), draft breadcrumb pointing to `/tools` while `/json-tools` has no published route, related tools/guides omitted until published, and measured `Time:` shown in the status bar.
