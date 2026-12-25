---
headings:
  definition: What the numbers are for
  steps: How to number the pages of a PDF
  examples: Covers, chapters and totals
  options: Position, style and first number
showExampleSizes: false
definition: |-
  Say "see page 14" in a meeting, and everyone finds it. Drop a stack of prints, and it can be sorted again. A PDF that was put together from several files usually has no numbers, or it starts at 1 several times.

  The numbers become text on the page. They're printed, and they stay when somebody forwards the file.
steps:
  - Choose the PDF. The preview shows the numbers right away.
  - Pick a position and a style.
  - To leave out a cover, type 2- under Pages.
  - Look at two or three pages, so that no number lies on a footer, and select Download.
examples:
  - title: A report whose cover has no number
    input: |-
      count=5
      pages=2-
      format=of
    shown: 5 pages, numbers from page 2 on, style 1 / 9
    note: The total counts the numbered pages. Set Start with to 2 if the cover should count.
  - title: The second volume continues the first
    input: |-
      count=3
      first=121
      format=page
    shown: 3 pages, starting with 121, style Page 1
options:
  - name: Position
    description: One of the corners or the middle, at the top or the bottom. Outer edge puts odd numbers on the right and even ones on the left, as in a book.
  - name: Style
    description: The number alone, between dashes, with the word Page, or with the total.
  - name: Pages
    description: "The pages that get a number, for example 2- or 3-10. Empty means all."
  - name: Start with
    description: The number on the first of these pages. It can be 0.
  - name: Text size
    description: In points. Printed books use 9 to 11.
errorReference:
  - code: PDF_BAD_PAGES
    description: The text under Pages is not a page or a range, or the PDF has fewer pages.
faq:
  - question: Can I use Roman numerals?
    answer: Not yet. For a preface, leave those pages out and number the rest from 1.
  - question: Can I take the numbers off again?
    answer: Not with this page. Your own file isn't changed, so keep it and make a new version from it.
  - question: Will the numbers cover my text?
    answer: They stand 10 mm from the edge of the paper. If there is something already, choose another position or a smaller size.
relatedGuideIds: [print-pdf-booklet]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Number after merging

If you put files together, do that first and number the result, so that the count runs through. The same goes for turning and deleting pages in [Organize PDF](/organize-pdf). A number that is on a page moves with it.

## Page number troubleshooting

**There are two numbers on each page.** The PDF had numbers before. They're part of the text, and this page can't tell them apart from other text. Use another corner, or print the source document without numbers.

**The numbers sit in different places.** The pages have different sizes. The distance is measured from the edge of each page.

**A wide page has its number on the long side.** It's placed the way the page is shown on a screen. When you bind wide and tall pages together, give the wide ones their own run with Pages.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Up to `20` files of `100 MB` can get the same numbering. The files stay on your device and are not sent to our servers. If a PDF had a password, the numbered copy has none.
