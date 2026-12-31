---
title: 'JPEG, PNG, WebP or AVIF: which one to use'
description: Choose an image format for photos, screenshots, logos and email, see what each one loses, and avoid the conversions that make a file larger.
topic: images
datePublished: 2026-12-24
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds:
  - image-converter
  - image-compressor
  - image-resizer
  - svg-to-png
  - png-to-ico
  - heic-to-jpg
  - merge-images
  - collage-maker
  - black-and-white-image
  - rotate-image
  - extract-images-from-pdf
---

On a website, use WebP or AVIF for photos and SVG for logos and icons. If the file has to open everywhere, such as in an email or an old program, use JPEG for photos and PNG for everything with text or sharp edges.

Is your picture in the wrong format? The [Image Converter](/image-converter) saves it as JPEG, PNG or WebP.

## Choose by what is in the picture

| Picture | On your website | To send to someone |
| --- | --- | --- |
| Photo | WebP or AVIF | JPEG |
| Screenshot with text | WebP (lossless) or PNG | PNG |
| Logo or icon | SVG | PNG |
| Cut-out with a transparent background | WebP or AVIF | PNG |
| Short animation | A video, or animated WebP | GIF |

## What the formats can do

| Format | Loses detail | Transparency | Animation |
| --- | --- | --- | --- |
| JPEG | Yes | No | No |
| PNG | No | Yes | With APNG |
| WebP | Your choice | Yes | Yes |
| AVIF | Your choice | Yes | Yes |
| GIF | Only 256 colors | On or off | Yes |

SVG is not in this table because it holds shapes and not pixels. It stays sharp at every size, but it cannot sensibly hold a photo.

## How much smaller are WebP and AVIF?

MDN, the web documentation of Mozilla, says that WebP photos are 25 to 35% smaller than JPEG at similar quality, and AVIF photos about 50% smaller. Lossless WebP is about 26% smaller than PNG. Averages hide a lot, so we also saved one picture ourselves: a cup of coffee on a wooden table, 600 × 400 pixels. For WebP and AVIF we took the lowest quality that came at least as close to the original as the JPEG did, measured with SSIM.

| Format | File size | Compared with the JPEG |
| --- | --- | --- |
| JPEG, quality 85 | 56,809 bytes | |
| WebP | 41,248 bytes | 27% smaller |
| AVIF | 34,340 bytes | 40% smaller |
| PNG | 441,801 bytes | 8 times larger |

A screenshot turns the order around. One page of this site, 1,280 × 900 pixels, took 83,381 bytes as a PNG and 35,060 as a lossless WebP. As a JPEG at quality 90 it was the largest of the three, with 100,648 bytes, and the letters had gray smudges.

All current browsers show both formats. AVIF needs Safari 16.1, Chrome 85, Firefox 93 or Edge 121. For older ones, let the browser choose:

```html
<picture>
  <source srcset="harbor.avif" type="image/avif">
  <source srcset="harbor.webp" type="image/webp">
  <img src="harbor.jpg" alt="Fishing boats in the harbor" width="1200" height="800">
</picture>
```

The browser takes the first line it understands. The `img` line is needed in any case, because it holds the description and the size.

## Conversions that do not help

- **JPEG to PNG.** The lost detail does not come back, and the file is often several times larger.
- **A small JPEG to WebP at high quality.** It can grow, because WebP then stores the marks of the old compression as if they were detail.
- **A screenshot to JPEG.** Letters get gray smudges around them.
- **Saving a JPEG again and again.** Each time costs some detail. Go back to the original for every new version.

## The size in pixels comes first

A phone photo is about 4,000 pixels wide. On a page it is often shown at 800. No format makes up for that. Bring it to twice the width at which it will be shown with the [Image Resizer](/image-resizer), and choose the format after that.

If a form has a limit such as 200 KB, the [Image Compressor](/image-compressor) looks for a quality that fits.

## Changing the format

The [Image Converter](/image-converter) turns JPEG, PNG, WebP, AVIF and GIF files into JPEG, PNG or WebP in your browser. It does not write AVIF, because browsers have no function for that. Use an image editor that can, such as GIMP, or the command line program `avifenc`. To get pixels from a drawing, use [SVG to PNG](/svg-to-png).

An iPhone saves photos as HEIC, which many programs and most browsers cannot open. Export the photo as JPEG before you send it to someone, or convert it with [HEIC to JPG](/heic-to-jpg).

## References

- [MDN: Image file type and format guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types)
- [MDN: The picture element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/picture)
- [web.dev: Image formats: AVIF](https://web.dev/learn/images/avif)
- [W3C: PNG specification](https://www.w3.org/TR/png-3/)
