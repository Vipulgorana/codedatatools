---
headings:
  definition: What the merged file keeps
  steps: How to merge PDF files
  examples: Which page ends up where
  options: Order, pages and bookmarks
showExampleSizes: false
definition: |-
  The new PDF holds the pages exactly as they were, so text can still be searched and images don't lose quality. Links, form fields, comments, attached files and bookmarks come along too.

  You can leave out pages on the way. Type 2-5 next to a file, and only those pages go into the new one.
steps:
  - Select Choose PDFs, or drop the files on the page.
  - Put them in order with the arrows.
  - If you don't want a whole file, type the pages you need in the field Pages.
  - Select Merge and download.
examples:
  - title: An application as one file
    input: |-
      cover-letter.pdf=1
      cv.pdf=2
      certificates.pdf=6 pages 1, 3-4
    shown: cover-letter.pdf (1 page), cv.pdf (2 pages) and certificates.pdf (6 pages, only 1 and 3-4)
    note: The names of the files become the bookmarks of the new PDF.
  - title: Two sides of a scanned stack
    input: |-
      front.pdf=3
      back.pdf=3 pages 3-1
    shown: front.pdf (3 pages) and back.pdf (3 pages, in the order 3-1)
    note: A range that counts down turns the order around. The pages don't alternate here. Move them into place with Organize PDF.
options:
  - name: Pages
    description: "One field for each file. Write single pages and ranges, such as 1-3, 8. A range can be open: 4- runs to the last page. Empty means all pages."
  - name: Bookmark for each file
    description: Adds the file names to the list of bookmarks, which most readers show at the side. Bookmarks that a file already had move under its name.
errorReference:
  - code: PDF_NO_FILES
    description: There is no PDF in the list yet.
  - code: PDF_BAD_PAGES
    description: The text in a Pages field is not a page or a range, or the file has fewer pages.
faq:
  - question: Can I merge PDFs with different page sizes?
    answer: Yes. Each page keeps its own size and direction, so an A4 page and a US Letter page can follow each other.
  - question: Can I add a photo or a Word file?
    answer: Not directly. Turn photos into a PDF with Images to PDF first, and save Word files as PDF in Word. Then merge them here.
  - question: What happens to a file with a password?
    answer: You're asked for the password when you add it. The merged PDF has none, so set a new one with Protect PDF if you need it.
  - question: Is a signed PDF still signed after merging?
    answer: No. A digital signature covers one exact file, and any change breaks it. Keep the signed original and send it as a file of its own.
relatedGuideIds: [pdf-file-size]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Merge, organize or attach?

| You want to | Use |
| --- | --- |
| Put whole files one after the other | This page |
| Mix pages from two files, or turn some of them | [Organize PDF](/organize-pdf) |
| Put scans or photos together | [Images to PDF](/images-to-pdf) |
| Get the result under an upload limit | [Compress PDF](/compress-pdf) afterwards |

## Merge PDF troubleshooting

**A file says "This PDF is locked".** It needs a password to open. Type it in the field below the name.

**The button stays gray.** One of the files has a problem that is written under its name. Fix it or remove the file with the cross.

**The new PDF is very large.** It's about as large as all the files together. Scans are usually the reason, and [Compress PDF](/compress-pdf) can bring them down.

**A form field changed its name.** Two files had a field with the same name. In one PDF they would always show the same text, so the second one gets a new name.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Up to `50` files of `100 MB` each fit into one PDF, as long as your device has enough memory. The files are read and merged on your device and are not sent to our servers. The new PDF doesn't say where its pages came from, except in the bookmarks if you leave them on.
