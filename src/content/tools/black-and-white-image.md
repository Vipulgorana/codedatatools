---
headings:
  definition: Gray isn't the same as black and white
  steps: How to make an image black and white
  examples: What becomes of a color
  options: Four looks and two sliders' worth of control
showExampleSizes: false
definition: |-
  What people call a black and white photo is made of many shades of gray. That's the first look here. Pure black and white has no gray at all, which suits scans, stamps, line art and cheap printers.

  You can also tint a photo brown like an old print, or invert it, for example to read a dark screenshot on paper.
steps:
  - Choose, drop or paste your images.
  - Pick a Look.
  - Change Contrast if the result seems flat. Values around 15 are a good start.
  - Check the preview and download.
examples:
  - title: A strong red in gray
    input: |-
      color=#c8102e
      tone=gray
    shown: The red of a warning sign, Shades of gray
    note: It gets quite dark, because the eye takes in little brightness from red.
  - title: A bright green in gray
    input: |-
      color=#4cbb17
      tone=gray
    shown: A leaf green, Shades of gray
  - title: Gray paper in a scan
    input: |-
      color=#d8d5cc
      tone=bw
      threshold=150
    shown: The gray of recycled paper, Only black and white, White from 150
  - title: A dark screenshot for the printer
    input: |-
      color=#1e1e1e
      tone=invert
    shown: A nearly black background, Inverted colors
options:
  - name: Look
    description: Shades of gray, Only black and white, Sepia or Inverted colors.
  - name: White from
    description: Only for pure black and white. Pixels at least this bright become white. With 0, a fitting value is worked out for each image.
  - name: Brightness and Contrast
    description: From -100 to 100, applied before the colors change.
  - name: Save as
    description: PNG keeps pure black and white crisp and small. For photos, JPEG makes smaller files.
errorReference:
  - code: TONE_NOT_A_COLOR
    description: The color in the example is not written as six digits and letters after a hash sign.
faq:
  - question: Can I get the colors back later?
    answer: No, a gray file no longer contains them. Keep the original.
  - question: Why do two different colors turn into the same gray?
    answer: They are equally bright to the eye. A chart that depends on red and green can become unreadable, so check it before you print.
  - question: Is this right for passport or ID photos?
    answer: Only if the office asks for a gray photo. Many now require color, so read their rules first.
relatedGuideIds: [image-formats]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Cleaning up a photographed page

Photos of paper come out gray and uneven. Pick **Only black and white** and leave White from at 0. If letters break apart, type a higher number. If dark patches appear in a corner, a lower one helps, though a strong shadow can't be removed this way.

When all pages look right, [Images to PDF](/images-to-pdf) puts them in one document.

## Black and white troubleshooting

**The photo looks dull.** Without color, contrast has to do the work. Try 15 for Contrast, and a little more for portraits in soft light.

**The edges in pure black and white look jagged.** There's no gray left to smooth them. Use a larger scan, or stay with shades of gray.

**The JPEG has gray dots around the letters.** That's JPEG compression. Save as PNG.

## Limits and privacy<span id="limits-and-resource-protection"></span>

You can work on `30` images in one go, with `50 MB` and 50 million pixels as the limit for each. All of it runs on your device. The images are not sent to our servers, and location data from the camera is left out of the result.
