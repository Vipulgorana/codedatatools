---
headings:
  definition: A frame without a photo editor
  steps: How to put a border on a picture
  examples: What the width adds
  options: Width, color and style
showExampleSizes: false
definition: |-
  A thin white edge sets a screenshot apart from a white slide, and a wide one makes a photo look like a print. Pick the width and color here, and the same frame goes on every picture in the list.
  
  The picture itself isn't made smaller. The frame is added around it.
steps:
  - Choose, drop or paste your images.
  - Set the Width of the border.
  - Pick a Color, or Other color and type its hex code.
  - Download the pictures, one by one or as a ZIP.
examples:
  - title: A landscape photo with a white edge
    input: |-
      image=2400x1600
      width=4
      color=#ffffff
    shown: Photo of 2400 × 1600 px, Width 4%
  - title: A photo card
    input: |-
      image=1080x1080
      width=5
      color=#ffffff
      style=card
    shown: Square of 1080 × 1080 px, Width 5%, Photo card
    note: The bottom edge leaves room to write on a print.
  - title: A dark line around a screenshot
    input: |-
      image=1366x768
      width=1
      color=#000000
    shown: Screenshot of 1366 × 768 px, Width 1%, black
options:
  - name: Width (%)
    description: Compared with the shorter side, so wide and tall pictures get a frame that looks the same.
  - name: Color
    description: White, black, grey, red or blue. Other color takes a hex code such as 1e40af with a hash sign.
  - name: Style
    description: The same edge on all sides, or a photo card with a bottom edge four times as wide.
  - name: Save as
    description: Keep the format of the picture, or choose PNG, JPEG or WebP.
errorReference:
  - code: BORDER_NO_WIDTH
    description: With a width of 0 there is no frame to add.
  - code: BORDER_BAD_COLOR
    description: The color code is not a hex code.
faq:
  - question: Can the frame be a different color on each picture?
    answer: Not in one run. The settings count for the whole list, so do each color as its own batch.
  - question: How do I fit a tall photo into a square post with a white edge?
    answer: A border keeps the shape of the picture. For a square, set it next to others in the Collage Maker or crop it first.
  - question: Does the frame lower the quality?
    answer: A PNG stays exact. JPEG and WebP are written again at high quality, as any editor does.
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## Frames for print

Photo labs often cut a little off every side. If a print must keep its white edge, make the border a bit wider than you want to see, around `6%` instead of `4%`.

To round the corners of the framed picture as well, continue with [Round Image Corners](/round-image-corners).

## Border troubleshooting

**The frame is hardly visible.** The width is a share of the shorter side. On a small screenshot, `1%` is only a few pixels.

**A transparent logo got a colored frame but no colored middle.** Only the edge is painted. Transparent parts inside stay transparent.

**The color code is refused.** Use three or six digits from 0 to 9 and A to F, with or without the `#`.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Up to `30` images at once, each at most `50 MB` and 50 million pixels. The frame is drawn by your browser, and the pictures are not sent to us.
