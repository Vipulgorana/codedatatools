---
headings:
  definition: How does an image get smaller without looking worse?
  steps: How to compress an image
  examples: How much room a size limit leaves
  options: Compression, size limit and format
showExampleSizes: false
definition: |-
  A photo holds more fine detail than people notice. JPEG and WebP drop part of it. For PNG files this page reduces the number of colors to 256 or fewer, which suits screenshots and graphics.

  If a form says "maximum 200 KB", enter 200 and the page looks for the best quality that fits.
steps:
  - Choose, drop or paste up to 30 images.
  - Leave Compression on Medium, or enter the limit you were given under Max KB.
  - Switch between Result and Original and look at faces, text and smooth areas such as sky.
  - Download one image, or all of them in a ZIP file.
examples:
  - title: A 12-megapixel photo for a form with a 200 KB limit
    input: 'image=4000x3000 target=200'
    note: 'That is very little. An ordinary photo needs about 1 bit for each pixel to look clean, so expect a result with fewer pixels.'
  - title: The same limit for an image of 1,200 × 900
    input: 'image=1200x900 target=200'
    note: 'Now there is room to spare. Making an image smaller first often gives a better result than compressing it hard.'
options:
  - name: Compression
    description: 'Light, Medium or Strong. For PNG it sets the number of colors: up to 256, 160 or 83.'
  - name: Max KB
    description: 'The largest file you accept, with 1 KB as 1,000 bytes. 0 turns the limit off.'
  - name: Save as
    description: 'Same format, JPEG or WebP. A PNG photo shrinks most when you change it to one of the other two.'
errorReference:
  - code: COMPRESS_INVALID_SIZE
    description: 'The image size or the limit is missing or zero.'
faq:
  - question: How do I get an image under 100 KB?
    answer: 'Enter 100 under Max KB. The page lowers the quality first. If that is not enough, it also reduces the width and height and tells you.'
  - question: Is this compression lossless?
    answer: 'Only for a PNG with few colors, which keeps every pixel. In all other cases some detail is removed for good, so keep the original.'
  - question: Why did a file stay the same?
    answer: 'The new version would have been larger, so you get your original back. This happens with images that a website or an app has compressed before.'
  - question: Can I compress the same photo again?
    answer: 'You can, but each round removes more. Start from the original every time and choose a stronger setting instead.'
relatedGuideIds: [image-formats]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## JPEG, PNG or WebP

| Your image | Best choice |
| --- | --- |
| Photo | JPEG, or WebP for a website |
| Screenshot with text | PNG with fewer colors |
| Logo or icon | PNG, or SVG if you have it |
| Photo saved as PNG | Change it to JPEG or WebP |

A photo in PNG format is the most common reason for a file of many megabytes. Changing the format there does more than any setting.

## What else is removed

The compressed file has no camera details, date or GPS position. When you get your original back, it still has them.

## Image compression troubleshooting

**The sky or a gradient has stripes.** Too few colors or too low a quality. Choose Light, or save a PNG photo as JPEG.

**Text has gray smudges around it.** That is typical of JPEG. Keep screenshots in PNG.

**The message says that the image cannot be made that small.** Choose a larger limit, or cut the image down first with the [Image Resizer](/image-resizer).

**The picture became smaller, not only the file.** The limit was too low for its size in pixels. The row under the file name says so.

**A PNG takes long.** Counting and choosing colors is slower than writing a JPEG. A photo of 12 megapixels can take several seconds.

## Limits and data handling<span id="limits-and-resource-protection"></span>

You can add up to `30` images of `50 MB` and 50 million pixels each. Compression happens in your browser, and the images are not sent to our servers.
