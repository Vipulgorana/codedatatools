---
headings:
  definition: One picture in pieces
  steps: How to split an image
  examples: Sizes of the pieces
  options: Columns, rows and format
showExampleSizes: false
definition: |-
  A wide panorama can become three posts that you swipe through, a square can fill a profile grid of nine, and a small drawing can be printed large on several sheets.

  Every pixel of the original ends up in exactly one piece.
steps:
  - Choose the image.
  - Set the number of Columns and Rows. The lines in the preview show the cuts.
  - Download all pieces in a ZIP file.
  - Use them in the order of their names, which give row and column.
examples:
  - title: A panorama for a three-part carousel
    input: |-
      image=3240x1350
      columns=3
      rows=1
    shown: Picture of 3240 × 1350 px in 3 columns
    note: Each part is 1080 × 1350 px, the tall format of many feeds.
  - title: A profile grid of nine
    input: |-
      image=3000x3000
      columns=3
      rows=3
    shown: Square of 3000 px in 3 columns and 3 rows
  - title: A poster on four sheets
    input: |-
      image=2480x3508
      columns=2
      rows=2
    shown: Picture of 2480 × 3508 px in 2 columns and 2 rows
options:
  - name: Columns and Rows
    description: Up to 20 each, and 100 pieces in all.
  - name: Save as
    description: Automatic keeps JPEG for JPEG photos and uses PNG otherwise.
errorReference:
  - code: SPLIT_NOTHING_TO_CUT
    description: One column and one row leave nothing to cut, and more than 100 pieces are too many.
faq:
  - question: Are all pieces the same size?
    answer: Within one pixel. A width of 1000 can't be divided by three, so one piece gets the extra pixel.
  - question: In which order do I post a grid?
    answer: Profile grids usually show the newest post first, so post the last piece first.
  - question: Can I cut at my own positions?
    answer: Not here. Crop Image cuts out any one part.
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Getting the shape right first

Three square tiles need a picture that is three times as wide as it is high. If yours isn't, the pieces won't be square. Trim it with [Crop Image](/crop-image) before you split.

For a poster, print every piece on its own sheet at the same scale, then cut the white margins and tape them together from the back.

## Splitting troubleshooting

**The pieces are not square.** The picture's shape doesn't match the number of columns and rows.

**They look soft after posting.** The network shrinks and compresses them. Start with at least 1080 px per piece.

**The browser asks to save many files.** Use the button for the ZIP file, which is one download.

## Limits and privacy<span id="limits-and-resource-protection"></span>

One image of up to `50 MB` and 50 million pixels. It is cut in your browser and is not sent to our servers.
