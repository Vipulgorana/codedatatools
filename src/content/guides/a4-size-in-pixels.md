---
title: 'A4 size in pixels: 96, 150, 200 and 300 dpi'
description: Pixel sizes of A4, A5, A3, US Letter and Legal for screen and print, how text looks at each one, and why changing the dpi number alone does nothing.
topic: images
datePublished: 2026-12-24
dateModified: 2026-12-26
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [images-to-pdf, image-resizer, image-compressor, change-image-dpi]
---

For a good print, an A4 page needs 2480 × 3508 pixels, which is 300 dpi. For reading on a screen, 1240 × 1754 pixels (150 dpi) will do. In CSS, where one inch is 96 pixels, A4 is about 794 × 1123.

| Paper | 96 dpi | 150 dpi | 200 dpi | 300 dpi |
| --- | --- | --- | --- | --- |
| A3 | 1123 × 1587 | 1754 × 2480 | 2339 × 3307 | 3508 × 4961 |
| A4 | 794 × 1123 | 1240 × 1754 | 1654 × 2339 | 2480 × 3508 |
| A5 | 559 × 794 | 874 × 1240 | 1165 × 1654 | 1748 × 2480 |
| US Letter | 816 × 1056 | 1275 × 1650 | 1700 × 2200 | 2550 × 3300 |
| US Legal | 816 × 1344 | 1275 × 2100 | 1700 × 2800 | 2550 × 4200 |

For another size, divide the millimeters by 25.4 and multiply by the dpi. A4 is 210 mm wide, so 210 ÷ 25.4 × 300 = 2480.

If the picture already exists, enter the width and height from the table in the [Image Resizer](/image-resizer).

## What the difference looks like

This is the same corner of a contract, set in 11 point type and saved at three sizes:

<div class="cdt-pictures">
  <figure>
    <img src="/examples/print-96dpi.webp" width="600" height="180" alt="The beginning of a printed paragraph with blurred letters" loading="lazy" decoding="async" />
    <figcaption>96 dpi: 151 KB for the page</figcaption>
  </figure>
  <figure>
    <img src="/examples/print-150dpi.webp" width="600" height="180" alt="The same paragraph, a little soft but easy to read" loading="lazy" decoding="async" />
    <figcaption>150 dpi: 293 KB</figcaption>
  </figure>
  <figure>
    <img src="/examples/print-300dpi.webp" width="600" height="180" alt="The same paragraph with sharp letters" loading="lazy" decoding="async" />
    <figcaption>300 dpi: 790 KB</figcaption>
  </figure>
</div>

The file sizes are for the whole page as a JPEG at quality 80. A form with a limit of 500 KB is therefore no problem at 150 dpi, and hard to meet at 300.

## Is my photo large enough?

Divide the pixels by the inches of the paper. A4 is 11.7 inches long, so a phone photo of 4032 × 3024 pixels has about 345 dpi if it fills the whole length. That's plenty. On A3 the same photo has 244 dpi, which still looks good, because people look at a larger picture from further away.

A screenshot is a different story. 1920 pixels across the long side of A4 are 164 dpi, and the small text in it will look soft on paper. Making the image larger afterwards doesn't bring back detail. Zoom in before you take the screenshot instead.

## Changing the dpi number does nothing by itself

Image files can carry a dpi value, and some forms ask for "a photo with 300 dpi". We saved the same picture twice, once marked 72 and once 300. Both files had exactly the same size, and only 4 bytes differed: the number itself. A printing program uses it to suggest a paper size. The picture is just as sharp or blurred as before.

If a form asks for 300 dpi, what matters is the number of pixels. A photo of 35 × 45 mm at 300 dpi is 413 × 531 pixels. Use the [Image Resizer](/image-resizer) to get to such a size.

## Making the PDF

The [Images to PDF](/images-to-pdf) tool puts your pictures on A4 or US Letter pages and shows each page before you download it. Its **Smaller file** setting limits the long side to 2,000 pixels, about 170 dpi on A4. If one picture has to stay below a limit in KB, use the [Image Compressor](/image-compressor) before that.

Leave a margin if the page is going to be printed at home. Many printers can't print on the outer 5 mm of the paper.

## References

- [ISO 216: Writing paper and certain classes of printed matter](https://www.iso.org/standard/36631.html)
- [CSS Values and Units: Absolute lengths](https://www.w3.org/TR/css-values-4/#absolute-lengths)
- [CSS Paged Media: Page size](https://www.w3.org/TR/css-page-3/#page-size-prop)
