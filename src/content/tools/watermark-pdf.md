---
headings:
  definition: What a watermark can and can't do
  steps: How to put a watermark on a PDF
  examples: How large the text gets
  options: Text, direction and strength
showExampleSizes: false
definition: |-
  DRAFT across the page keeps an old version from being signed by mistake. The name of the recipient reminds them that the copy is theirs.

  It's a message and not a lock. Someone with a PDF editor can take the text out again. If that must not happen, save the pages as images afterwards.
steps:
  - Choose the PDF and type the text.
  - Set the direction and the size. Long texts get smaller by themselves, so that they fit.
  - Lower the strength until the page can be read easily.
  - Select Download.
examples:
  - title: A draft on A4
    input: |-
      text=DRAFT
      page=210x297 mm
      count=12
    shown: DRAFT on 12 pages of A4, diagonal, medium
  - title: A name repeated over the first page
    input: |-
      text=Copy for M. Rossi
      layout=tiles
      page=210x297 mm
      count=4
      pages=1
    shown: Copy for M. Rossi on page 1 of 4, repeated, medium
    note: Repeated text is harder to cut away, because there is no part of the page without it.
options:
  - name: Text
    description: Up to 120 characters in any script. Letters that the PDF font doesn't have, such as Hindi or Japanese, are added as a picture.
  - name: Direction
    description: Diagonal from corner to corner, straight across the middle, or repeated over the whole page.
  - name: Size
    description: Small, Medium or Large, measured against the page and not in points.
  - name: Color
    description: Gray suits most documents. Red is seen first.
  - name: Strength (%)
    description: 25 can be read and doesn't disturb. 100 covers what is under it.
  - name: Pages
    description: For example 1 or 2-5. Empty means every page.
errorReference:
  - code: PDF_NO_TEXT
    description: No text has been typed yet.
  - code: PDF_BAD_PAGES
    description: The text under Pages is not a page or a range, or the PDF has fewer pages.
faq:
  - question: Can I use a logo as the watermark?
    answer: Not here, only text.
  - question: Can the watermark be removed?
    answer: By you, yes. Keep the file without it. Others need a PDF editor, or they can type the text again, so don't rely on it to protect a secret.
  - question: Is the text still searchable?
    answer: Yes, the pages keep their text. Searching also finds the watermark, unless it was added as a picture.
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Make it harder to remove

1. Choose Repeated, so that the text crosses every part of the page.
2. Turn the pages into images with [PDF to JPG](/pdf-to-jpg) and back into a file with [Images to PDF](/images-to-pdf). Then the watermark is part of the picture. The text can no longer be searched, though.

A password from [Protect PDF](/protect-pdf) is another matter. It keeps strangers out, while a watermark speaks to people who have the file.

## Watermark troubleshooting

**A photo or a gray box hides nothing, but the text looks pale on it.** That's the see-through effect. Raise the strength or choose a darker color.

**The text is tiny.** It's long and has to fit on one line. Shorten it, or use Repeated with fewer words.

**Every page has a different size of text.** The size follows the page. A mix of A4 and receipts gives a mix of sizes.

## Limits and data handling<span id="limits-and-resource-protection"></span>

You can add up to `20` files of `100 MB` each. The text and the files are used on your device and are not sent to our servers. The text you type isn't kept for your next visit.
