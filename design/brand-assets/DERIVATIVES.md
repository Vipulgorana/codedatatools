# Brand asset provenance and derivatives

## Original (authoritative, never modified)
- `logo-original.svg` — founder-supplied CodeDataTools lockup, 1536×768.
- sha256 `73824f2209a99b2ad2c9fdd8ee4e73a1fbe7dea1dd168d2d419bb7610a42bff2` (enforced by `tests/unit/brand-assets.test.ts`).
- Contains an embedded C2PA content-credentials manifest (`<metadata>`). It is **preserved in this file**. It describes this file only; it is not copied into derivatives because any edit invalidates its signature and copying it would misrepresent the derivative's provenance.

## Production files (written by `scripts/build-brand-assets.mjs`, ADR-065)
Since 2026-12-24 the script takes the symbol paths of the original, makes every square 95% of its size around its own centre, makes the two joins a little thicker and fits the result into a 32×32 box. The lettering is copied from the original, rounded to a tenth of a unit, with the inner shapes of letters as holes.

| File | Content | Purpose |
|---|---|---|
| `public/brand/tab-icon-light.svg` | Symbol with squares at 85%, on whole pixels at 16 px (ADR-067): tiles `#111827`, centre `#05FCC0` | Light favicon |
| `public/brand/tab-icon-dark.svg` | The same with `#FFFFFF` tiles | Dark favicon |
| `public/brand/apple-touch-icon.png` | Light symbol at 128×128, centred on an opaque white 180×180 canvas | iOS home-screen icon |
| `public/brand/search-icon.png` | Light tab icon at 192×192 on opaque white (ADR-088) | Icon in search results |
| `public/favicon.ico` | The same at 16, 32 and 48 px | Programs that ask for `/favicon.ico` |
| `public/brand/sharing/` | Light logo, by `scripts/build-og-image.mjs` | Sharing images |
| `src/brand/logo-paths.ts` | Symbol with squares at 95% and the lettering; colours from CSS tokens | Inline `BrandLogo` component, sharing images |

`tests/unit/brand-assets.test.ts` checks the geometry, the colours, the lettering and that the original file is unchanged.
