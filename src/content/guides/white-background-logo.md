---
title: 'Remove the white box around a logo'
description: 'A logo saved as JPEG always has a background. How to make the white see-through, get rid of the pale rim, and keep it from coming back.'
topic: images
datePublished: 2026-12-28
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-28
relatedToolIds:
  - make-background-transparent
  - image-converter
  - signature-maker
  - png-to-ico
  - svg-to-png
  - round-image-corners
---

The white box is part of the picture. JPEG can't store see-through areas, so every logo saved as JPEG gets a background, usually a white one. Ask for the original first, best as SVG or as PNG with transparency. If nobody has it, remove the white and save the logo as PNG.

The [Transparent Background Maker](/make-background-transparent) removes one plain color, such as the white around a logo. It can't cut a person out of a photo.

## Why removing "white" is not enough

We drew a logo on white, saved it as JPEG at quality 85 and removed only the pixels that were exactly white. The first picture shows what stayed:

<div class="cdt-pictures">
  <figure>
    <img src="/examples/logo-exact-white.webp" width="600" height="240" alt="A green ring and the word Harbor on light blue, with ragged white blocks around both" loading="lazy" decoding="async" />
    <figcaption>Only exact white removed</figcaption>
  </figure>
  <figure>
    <img src="/examples/logo-similar-shades.webp" width="600" height="240" alt="The same logo with clean outlines. The hole of the ring and the holes of the letters are still white" loading="lazy" decoding="async" />
    <figcaption>Similar shades at 12%</figcaption>
  </figure>
  <figure>
    <img src="/examples/logo-inside-too.webp" width="600" height="240" alt="The same logo. The light blue background now shows through the ring and the letters too" loading="lazy" decoding="async" />
    <figcaption>Also inside the subject</figcaption>
  </figure>
</div>

JPEG works in blocks of pixels. In a block that touches the logo, the white around it turns into many shades that are almost white. In our file, 12% of the white pixels were no longer pure white. You don't see that on a white page, only once the rest has gone.

## Remove it step by step

1. Open the logo in the [Transparent Background Maker](/make-background-transparent). It takes the color from the corners.
2. Start with Similar shades at 12%. If a pale rim stays, raise it a few points at a time. If parts of the logo vanish, lower it.
3. Look at the holes, as in an "o" or a ring. If they should be see-through too, turn on Also inside the subject. Leave it off if the logo has white parts that belong to it.
4. Save it as PNG and put it on a dark and on a colored background. A rim that you miss on white shows up there.

## If a rim stays

Along a curved edge, the pixels are a mix of the logo and the white behind it. The tool makes the lightest of them half see-through. A few keep some white, and on a dark page you may see a thin pale line.

- **Start from a larger file.** The rim is about one pixel wide. If you make the logo four times smaller afterwards, it nearly disappears.
- **Use the least compressed file you have.** A logo that was sent through a chat app has more almost-white pixels.
- **For a simple logo, draw it again as SVG.** It has no pixels, so it has no rim at any size.

## When the white comes back

- **You saved it as JPEG again.** The see-through parts are filled, with white or with black depending on the program. Keep the PNG, or use WebP on a website. The guide on [image formats](/guides/image-formats) compares them.
- **You took a screenshot of it.** A screenshot includes whatever is behind the logo.
- **The program shows white behind it.** Many viewers do that. Put the file on a colored slide or page to find out.
- **An upload changed it.** Some sites turn every picture into a JPEG. Then give the logo the background color of the page before you upload it.

## A signature or a stamp

A photo of a signature on paper has gray paper, not white. Take it in even light, let the tool use the corner color, and raise Similar shades to between 15% and 25%. It's often quicker to draw it with the [Signature Maker](/signature-maker), which has no background to begin with.

## References

- [W3C: PNG specification](https://www.w3.org/TR/png-3/)
- [ITU-T T.81: The JPEG standard (PDF)](https://www.w3.org/Graphics/JPEG/itu-t81.pdf)
- [MDN: Image file type and format guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types)
