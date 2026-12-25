---
headings:
  definition: What cropping does to a PDF
  steps: How to crop a PDF
  examples: Sizes after the cut
  options: Frame, margins and pages
showExampleSizes: false
definition: |-
  A paper with wide margins is hard to read on a phone, and a scan often has a gray strip along its edge. Crop the pages, and the text fills the screen.

  Cropping changes which part of a page is shown and printed. The cut part isn't deleted from the file. For secrets, use [Redact PDF](/redact-pdf).
steps:
  - Choose the PDF.
  - Drag the edges of the frame, or select Trim white edges.
  - Decide under Crop whether all pages get the same frame.
  - Go to another page to see whether anything is cut off, then select Download PDF.
examples:
  - title: An article for the tablet
    input: |-
      page=210x297 mm
      left=25
      top=30
      right=25
      bottom=30
    shown: A4 with 25 mm off each side and 30 mm off the top and bottom
  - title: Only the address label from a shipping PDF
    input: |-
      page=210x297 mm
      left=0
      top=0
      right=105
      bottom=149
    shown: A4 with only the upper left quarter kept
    note: Many label printers take this size, 105 × 148 mm.
options:
  - name: Crop
    description: All pages, the one you see, or only odd or even ones. Book scans often need a different frame for left and right pages.
  - name: Trim white edges
    description: Looks for the first mark on each side. For several pages, the frame is made large enough for all of them.
  - name: Left, Top, Right and Bottom
    description: How much is cut off, in millimeters of the page you see.
errorReference:
  - code: PDF_NOTHING_LEFT
    description: The margins are larger than the page. At least 5 mm have to stay.
faq:
  - question: Can the cut part be seen again?
    answer: Yes. A PDF editor can reset the crop, because only the visible area was changed.
  - question: Does the file get smaller?
    answer: No, the hidden part is still in it.
  - question: Can I give every page its own frame?
    answer: Crop one page, download, open the result and go on with the next.
relatedGuideIds: [redact-pdf]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Crop PDF troubleshooting

**Trim white edges leaves a wide margin.** Something small stands there, such as a page number or a speck on a scan. Drag the frame over it.

**The print is larger than before.** Printer dialogs enlarge a small page to fill the paper. Choose "Actual size" or 100%.

**Pages have different sizes.** The frame is a share of each page. On a page twice as large, twice as much is cut off.

**Text is still found by search although it's cut off.** That's the hidden part. It goes away only when you print the pages or [turn them into images](/pdf-to-jpg).

## Limits and privacy<span id="limits-and-resource-protection"></span>

One PDF at a time, up to `100 MB`. It's opened, cropped and saved on your device and is not sent to our servers.
