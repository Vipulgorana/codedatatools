# Brand asset provenance and derivatives

## Original (authoritative, never modified)
- `logo-original.svg` — founder-supplied CodeDataTools lockup, 1536×768.
- sha256 `73824f2209a99b2ad2c9fdd8ee4e73a1fbe7dea1dd168d2d419bb7610a42bff2` (enforced by `tests/unit/brand-assets.test.ts`).
- Contains an embedded C2PA content-credentials manifest (`<metadata>`). It is **preserved in this file**. It describes this file only; it is not copied into derivatives because any edit invalidates its signature and copying it would misrepresent the derivative's provenance.

## Production symbol (drawn by `scripts/build-brand-assets.mjs`, ADR-064)
Since 2026-12-24 the symbol is no longer copied from the original. The script draws a new 3×3 grid with wider gaps.

| File | Content | Purpose |
|---|---|---|
| `public/brand/logo-symbol-light.svg` | Tiles `#111827`, centre `#10B981` | Light favicon, static symbol |
| `public/brand/logo-symbol-dark.svg` | Tiles `#FFFFFF`, centre `#05FCC0` | Dark favicon |
| `public/brand/apple-touch-icon.png` | Light symbol at 120×120, centred on an opaque white 180×180 canvas | iOS home-screen icon |
| `public/brand/social-card.png`, `public/brand/social/` | Dark symbol beside live text, by `scripts/build-og-image.mjs` | Sharing images |
| `src/brand/logo-paths.ts` | Same paths; colours from `--cdt-logo-tile` and `--cdt-logo-center` | Inline `BrandLogo` component |

`tests/unit/brand-assets.test.ts` checks the geometry, the colours and that the original file is unchanged.

## Not derived (founder decision, Prompt 05)
- Full lockup / wordmark SVG — deferred (RISKS D15). The UI uses the symbol + live-text wordmark.
