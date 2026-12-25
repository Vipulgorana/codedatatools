---
headings:
  definition: Less paper, or a small book
  steps: How to put several pages on one sheet
  examples: What stands on which sheet
  options: Layout, paper and order
showExampleSizes: false
definition: |-
  Forty slides don't need forty sheets of paper. Put four on each, and the handout fits in a pocket. Your printer dialog may do that too, but here you get a PDF that you can check, send and print anywhere.

  Booklet to fold sorts the pages so that a stack printed on both sides becomes a small book.
steps:
  - Choose the PDF.
  - Pick the number of pages under On one sheet, and the paper.
  - Look at the preview. The sheet turns to landscape by itself when that leaves more room.
  - Download and print without scaling.
examples:
  - title: Ten slides, four on a page
    input: |-
      count=10
      sheet=4
    shown: 10 pages, 4 on one sheet
  - title: A booklet from eight pages
    input: |-
      count=8
      sheet=booklet
    shown: 8 pages, Booklet to fold
    note: Fold the two sheets together once, and page 1 is on the front.
options:
  - name: On one sheet
    description: 2, 4, 6, 9 or 16 pages, or a booklet with two pages on each side.
  - name: Paper
    description: A4, US Letter or A3. A booklet on A4 has pages of A5.
  - name: Order
    description: Row by row or column by column, for 4 pages and more.
  - name: Line around pages
    description: A thin gray line, useful for slides with a white background.
errorReference:
  - code: PDF_UNKNOWN_SHEET
    description: The layout or the paper size is not in the list.
faq:
  - question: How do I print the booklet?
    answer: Choose "Print on both sides" and "Flip on short edge" in the printer dialog, and 100% as the size. Print the first two pages as a test.
  - question: Can I still read 16 pages on one sheet?
    answer: Slides with large text, yes. A normal letter is too small at a quarter of its size, so stay with 2.
  - question: What happens when the pages have different sizes?
    answer: The layout follows the first page. Every other page is scaled until it fits into its place.
relatedGuideIds: [print-pdf-booklet]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## How a booklet is sorted

A sheet has four pages: two on the front, two on the back. For eight pages, the outer sheet holds 8 and 1 on the front and 2 and 7 on the back. If the number of pages can't be divided by four, the last ones stay empty. With more than about 60 pages, the fold gets thick. Split the document into several booklets then.

## Pages per sheet troubleshooting

**The back of the booklet is upside down.** The printer flipped on the long edge. Choose "Flip on short edge".

**There is a wide white margin.** The shape of your pages and the paper don't match. Try another number of pages. Slides fit well with 2, 6 or 9.

**Links and form fields don't work any more.** Each page is now a small drawing on the sheet. Form fields and comments are still visible, but they're fixed.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Up to `20` files of `100 MB` each can be arranged in one go. Your browser does the work, and the files are not sent to our servers. Text stays text, so the sheets are sharp in print and can be searched.
