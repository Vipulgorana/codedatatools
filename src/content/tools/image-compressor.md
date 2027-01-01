---
headings:
  definition: How does an image get smaller without looking worse?
  steps: How to compress an image
  examples: How much room a size limit leaves
  options: Size limit, quality and format
showExampleSizes: false
definition: |-
  A photo holds more fine detail than people notice, and JPEG and WebP save space by dropping part of it. For PNG files, this page reduces the number of colors to 256 or fewer, which suits screenshots and graphics.

  Does a form say "maximum 200 KB"? Enter 200, and the page looks for the best quality that fits.
steps:
  - Choose, drop or paste up to 30 images.
  - If you were given a limit, type it under Make it smaller than, or press one of the common values. If the form also names a smallest size, enter that under Not smaller than. Without a limit, pick a quality.
  - To add more pictures, use Choose another image next to Download.
  - Switch between Result and Original and look at faces, text and smooth areas such as sky.
  - Download one image, or all of them in a ZIP file.
examples:
  - title: A 12-megapixel photo for a form with a 200 KB limit
    input: image=4000x3000 target=200
    shown: Photo of 4000 × 3000 px, limit set to 200 KB
    note: That's very little room. An ordinary photo needs about 1 bit for each pixel to look clean, so expect a result with fewer pixels.
  - title: The same limit for a smaller photo
    input: image=1200x900 target=200
    shown: Photo of 1200 × 900 px, limit set to 200 KB
    note: Now there's room to spare. Making an image smaller first often looks better than compressing it hard.
options:
  - name: Make it smaller than
    description: The largest file you accept in KB, with 1 KB as 1,000 bytes. Leave it empty if there is no limit.
  - name: Or pick a quality
    description: "Best looking, Balanced or Smallest. For PNG it sets the number of colors: up to 256, 160 or 83."
  - name: Not smaller than
    description: The smallest file the form accepts, if it names one. It works together with the limit. If the file would be smaller, the page raises the quality first and then adds pixels.
  - name: Save as
    description: Same format, JPEG or WebP. A PNG photo shrinks most when you change it to one of the other two.
errorReference:
  - code: COMPRESS_INVALID_SIZE
    description: The image size or the limit is missing or zero.
faq:
  - question: How do I get an image under 100 KB?
    answer: Type 100 under Make it smaller than. The page lowers the quality first. If that isn't enough, it also reduces the width and height and tells you.
  - question: The form wants a photo between 20 and 50 KB. How do I do that?
    answer: Type 50 under Make it smaller than and 20 under Not smaller than. If the best quality is still below 20 KB, the picture gets more pixels in the same shape, and the page tells you. It takes up more space but shows no more detail.
  - question: Is this compression lossless?
    answer: Only for a PNG with few colors, which keeps every pixel. In all other cases some detail is gone for good, so keep the original.
  - question: Why did a file stay the same?
    answer: The new version would have been larger, so you get your original back. This happens with images that a website or an app has already compressed.
  - question: Can I compress the same photo again?
    answer: You can, but each round removes more. It's better to go back to the original and choose a stronger setting.
relatedGuideIds:
  - upload-size-limits
  - image-formats
  - a4-size-in-pixels
  - zip-not-smaller
  - check-file-not-uploaded
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## What Best looking and Smallest look like

This is the middle of a photo of 600 × 400 pixels, cut out after compressing. The full file went from 188 KB to 57 KB with Best looking and to 27 KB with Smallest. Look at the bubbles in the coffee and the edge of the cup:

<div class="cdt-pictures">
  <figure>
    <img src="/examples/compress-original.webp" width="220" height="150" alt="Close-up of coffee in a cup, with fine bubbles" loading="lazy" decoding="async" />
    <figcaption>Original: 188 KB</figcaption>
  </figure>
  <figure>
    <img src="/examples/compress-light.webp" width="220" height="150" alt="The same close-up after light compression, hardly different" loading="lazy" decoding="async" />
    <figcaption>Best looking: 57 KB</figcaption>
  </figure>
  <figure>
    <img src="/examples/compress-strong.webp" width="220" height="150" alt="The same close-up after strong compression, with smoother coffee and rougher edges" loading="lazy" decoding="async" />
    <figcaption>Smallest: 27 KB</figcaption>
  </figure>
</div>

Photo: Rachel Michetti, CC0

## JPEG, PNG or WebP

| Your image | Best choice |
| --- | --- |
| Photo | JPEG, or WebP for a website |
| Screenshot with text | PNG with fewer colors |
| Logo or icon | PNG, or SVG if you have it |
| Photo saved as PNG | Change it to JPEG or WebP |

If an image takes up many megabytes, check the format first. It's often a photo saved as PNG, and changing that does more than any setting here.

## Image compression troubleshooting

**The sky or a gradient has stripes.** There are too few colors, or the quality is too low. Choose Best looking, or save a PNG photo as JPEG.

**Text has gray smudges around it.** JPEG does that. Keep screenshots in PNG.

**The message says that the image cannot be made that small.** Choose a larger limit, or bring the image down first with the [Image Resizer](/image-resizer).

**The picture itself became smaller, not only the file.** The limit was too low for that many pixels. The row under the file name tells you when this happens.

**The picture has more pixels than before.** You set a smallest size, and the file was too small even at the best quality. If the form insists on exact pixels as well, both rules may be impossible to meet together. Ask its help desk.

**A PNG takes long.** Counting and choosing colors is slower than writing a JPEG, and a 12-megapixel photo can take several seconds.

## Limits and privacy<span id="limits-and-resource-protection"></span>

You can add up to `30` images of `50 MB` and 50 million pixels each. They're compressed in your browser and are not sent to our servers. The compressed file has no camera details, date or GPS position, but if you get your original back, it still has them.
