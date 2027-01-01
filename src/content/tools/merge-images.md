---
headings:
  definition: Several pictures, one file
  steps: How to combine images
  examples: Sizes of the result
  options: Layout, sizes and gap
showExampleSizes: false
definition: |-
  Two screenshots that belong together, a before and an after, or six photos for one post: join them and send a single picture.

  Put the files in order, pick how they are arranged, and check the preview before you download.
steps:
  - Choose two or more images.
  - Move them up or down until the order is right.
  - Pick a Layout. For a grid, set the number of columns.
  - Add a gap if you like, then download.
examples:
  - title: Two screenshots, one below the other
    input: |-
      images=1080x2400 1080x1600
      direction=down
    shown: Screenshots of 1080 × 2400 and 1080 × 1600 px, one below the other
  - title: Before and after
    input: |-
      images=1600x1200 800x600
      direction=across
      gap=20
    shown: Photos of 1600 × 1200 and 800 × 600 px, side by side with a 20 px gap
    note: The larger photo is made smaller, so both have the same height.
  - title: A grid of four
    input: |-
      images=1000x1000 1000x1000 1000x1000 1000x1000
      direction=grid
      columns=2
    shown: Four squares of 1000 px in two columns
options:
  - name: Layout
    description: One below the other, side by side, or in a grid that fills row by row.
  - name: Sizes
    description: Line up edges makes larger pictures smaller until they match. Keep as they are centers each one in its place.
  - name: Gap and Background
    description: Space between pictures, filled with white, black or nothing.
  - name: Save as
    description: PNG for screenshots, JPEG for photos. JPEG has no transparency.
errorReference:
  - code: JOIN_TOO_FEW
    description: There is only one image.
  - code: JOIN_TOO_LARGE
    description: The result would have more than 50 million pixels or a side above 16,384 pixels.
faq:
  - question: Are my pictures enlarged?
    answer: No. To line up edges, the larger ones shrink.
  - question: Can I overlap or blend photos like a panorama?
    answer: No, they are placed next to each other. A panorama needs software that finds matching points.
  - question: Why is the file so big?
    answer: PNG keeps every pixel, which is heavy for photos. Choose JPEG.
relatedGuideIds: [image-formats]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## A long chat in one screenshot

Take the screenshots from top to bottom, each starting where the last one ended. Phones repeat the header and the input bar, so trim those with [Crop Image](/crop-image) first. Then join with no gap.

For pages that will be printed, [Images to PDF](/images-to-pdf) is the better choice.

## Merging troubleshooting

**The result is too large.** Phone photos are big. Make them smaller with the [Image Resizer](/image-resizer), then join them.

**One picture looks blurry.** It was much smaller than the others, and they were shrunk to match it. Keep the sizes as they are, or find a larger copy.

**The order is wrong.** Use the arrows in the list; the preview follows.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Up to `30` images of `50 MB` and 50 million pixels each. They are joined on your device and are not sent to our servers. The new file has no camera or location data.
