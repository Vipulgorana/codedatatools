---
headings:
  definition: Which way of splitting fits
  steps: How to split a PDF
  examples: How the new files are named
  options: Four ways to split
showExampleSizes: false
definition: |-
  Need page 7 of a manual, or one invoice from a year of them? Click the pages, and you get a PDF with only those.

  A long scan with many documents works the other way. Write the ranges, for example 1-4, 5-9, 10-12, and each becomes a file of its own.
steps:
  - Choose a PDF. All of its pages appear below.
  - Click the pages you want, or choose another way under Split.
  - Check the blue pages. If you make several files, the number of the file stands under each page.
  - Select Download. More than one file comes as a ZIP.
examples:
  - title: Three contracts scanned in one go
    input: |-
      file=scan
      pages=12
      split=ranges
      ranges=1-4, 5-9, 10-12
    shown: scan.pdf with 12 pages, one file per range, 1-4, 5-9, 10-12
    note: The zeros in the names keep the files in order in a folder.
  - title: A worksheet for every student
    input: |-
      file=worksheets
      pages=8
      split=every
      every=2
    shown: worksheets.pdf with 8 pages, split every 2 pages
options:
  - name: Pick pages, one file
    description: All the pages you click or type go into one new PDF, in the order you typed them.
  - name: One file per range
    description: Each part between two commas becomes a PDF. The ranges may overlap.
  - name: Every few pages
    description: Cuts after a fixed number of pages. The last file can be shorter.
  - name: Every page on its own
    description: One PDF for each page.
errorReference:
  - code: PDF_BAD_PAGES
    description: The pages are missing, are not written as numbers and ranges, or are not in this PDF.
  - code: PDF_UNKNOWN_SPLIT
    description: The way to split is not one of the four in the list.
faq:
  - question: Does the page I took out still contain the rest of the PDF?
    answer: No. The new file is built only from what its pages use. Text, images, comments and bookmarks of the other pages aren't in it.
  - question: Can I split a PDF by file size?
    answer: Not by a number of MB. Try Every few pages and look at the size of the files. If a single page is too large, compress the PDF first.
  - question: Why is one page almost as large as the whole file?
    answer: It probably uses the same fonts and images as the others, and they have to be in every file. Compress PDF may help.
  - question: Can I cut a page in half?
    answer: No, this page works with whole pages.
relatedGuideIds: [pdf-file-size]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Tips for typing pages

- `8-` means from page 8 to the end, and `-3` means the first three pages.
- `5-1` takes the pages in reverse order.
- Count the pages of the file, not the numbers printed on them. A book with a preface can have page 1 on its ninth sheet.

## Split PDF troubleshooting

**The message says "There is no page …".** The number is higher than the count next to the file name. Printed page numbers often start later than the file does.

**A link in the new file does nothing.** It led to a page that is in another file now. Links between pages that stayed together still work.

**The ZIP file doesn't open on a phone.** Tap it in the Files app. That unpacks it into a folder.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The PDF can have up to `100 MB`, and one run makes up to `500` files. The pages are taken out in your browser, and the file isn't sent to our servers. Files attached to the PDF are left out of the parts, because nobody can tell which part they belong to.
