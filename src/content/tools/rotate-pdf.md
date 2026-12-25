---
headings:
  definition: Turning a page for good
  steps: How to rotate a PDF and save it
  examples: Only the pages that need it
  options: Direction and choice of pages
showExampleSizes: false
definition: |-
  The rotate button in most PDF readers only turns the view. Send the file, and the next person sees it sideways again. Here the turn is saved in the PDF.

  You don't have to click every page. Odd, even, wide or tall pages can be turned in one go, in up to 20 files at a time.
steps:
  - Choose one or more PDFs.
  - Set the direction under Turn.
  - Choose which pages to turn.
  - Go through the preview and select Download.
examples:
  - title: Wide tables in a tall report
    input: |-
      sheets=tall tall wide tall wide
      which=landscape
      turn=90
    shown: 5 pages, of which 3 and 5 are wide. Turn the wide pages right.
    note: Useful before printing, so that all sheets come out in the same direction.
  - title: A scan where every second sheet is upside down
    input: |-
      sheets=tall tall tall tall
      which=even
      turn=180
    shown: 4 tall pages, turn the even ones upside down
options:
  - name: Turn
    description: Right or left by a quarter, or upside down.
  - name: Which
    description: All pages, odd or even ones, wide or tall ones, or a list such as 2, 5-7.
errorReference:
  - code: PDF_BAD_PAGES
    description: The list of pages is empty, is not written as numbers and ranges, or names a page that doesn't exist.
faq:
  - question: Does this change the quality?
    answer: No. The PDF only gets a note for each page that says how to show it. Text and images stay as they are, and the file has almost the same size.
  - question: Can I turn a page by a few degrees?
    answer: No, only by quarters. For a crooked scan, scan it again or straighten it in the scanner app.
  - question: What if only one page is wrong?
    answer: Choose Only some pages and type its number, or click it in Organize PDF.
relatedGuideIds: [pdf-sideways]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Rotate PDF troubleshooting

**The page turned the wrong way.** Switch between right and left. The preview changes at once, and your own file is never touched.

**"No page of this PDF has that shape".** All pages are tall, or all are wide. The shape is the one you see on the screen, after any turn that was saved before.

**The print is still sideways.** Printer drivers turn pages to fit the paper. Look for an option such as "Auto-rotate" and switch it off.

**A signed file lost its signature.** Turning a page changes the file, and the signature no longer fits it.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Up to `20` files of `100 MB` each. They're turned in your browser and are not sent to our servers. A locked PDF asks for its password first and is saved without it.
