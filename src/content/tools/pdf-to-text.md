---
headings:
  definition: Text without the PDF around it
  steps: How to turn a PDF into text
  examples: How columns are kept
  options: Layout, pages and page numbers
showExampleSizes: false
definition: |-
  Copying from a PDF reader breaks lines in the middle, mixes columns and stops at the end of each page. Here you get the text of all pages in one go, as a plain file that every editor opens.

  A scanned page is only a picture of words. There is no text in it to take out.
steps:
  - Choose the PDF. The text appears below.
  - Change Layout to Keep columns for tables, invoices and price lists.
  - Type page numbers if you need only a part.
  - Select the text you want and copy it, or download it as a TXT file.
examples:
  - title: Three lines of an invoice with Keep columns
    input: |-
      50 700 60 Article
      250 700 40 Pieces
      400 700 40 Price
      50 680 80 Notebook A5
      250 680 10 12
      400 680 30 38.40
      50 660 70 Pencil HB
      250 660 10 50
      400 660 30 17.50
    shown: Three lines with an article, a number of pieces and a price
    note: The columns line up in an editor with letters of equal width, such as the one here.
options:
  - name: Layout
    description: Running text follows the order in which the file stores the words. Keep columns puts every line where it stands on the page.
  - name: Pages
    description: For example 1-3, 5. Empty means the whole PDF.
  - name: Page numbers in the text
    description: Adds a line such as "--- Page 3 ---" before each page, so that you can find the place again.
errorReference:
  - code: PDF_NO_TEXT_FOUND
    description: None of the pages has text, which is typical for scans.
faq:
  - question: Can it read a scanned document?
    answer: No. That needs text recognition (OCR), which this page doesn't have. Many scanner apps and office programs can do it.
  - question: Are bold text, headings and images kept?
    answer: No, the result is plain text. For the images, use Extract Images from PDF.
  - question: Can I open the result in Word?
    answer: Yes. Word opens TXT files, but the look of the document is gone.
  - question: How do I get a table into Excel?
    answer: Use Keep columns, paste the text into Excel and choose Text to Columns with Fixed width.
relatedGuideIds: [redact-pdf]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## PDF to text troubleshooting

**The letters are nonsense.** The PDF uses a font without a list that says which sign is which letter. Copying in any reader gives the same result. Try the source file, or text recognition.

**Two columns of a newspaper are mixed.** Choose Running text. Keep columns reads across the whole page.

**Words are split or glued together.** Some programs store every letter with its own position, and the spaces have to be guessed from the gaps.

**Headers and page numbers are in the way.** They're part of each page. Remove them in your editor with find and replace. The [Word Counter](/word-counter) counts them too.

## Limits and data handling<span id="limits-and-resource-protection"></span>

Up to `20` files of `100 MB` each. The text is read on your device and is not sent to our servers. Text that can't be seen on the page, for example white on white or behind an image, is part of the result as well.
