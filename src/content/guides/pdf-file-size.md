---
title: 'Why is my PDF so large, and how to shrink it'
description: The same page took 9 KB as text and 3.2 MB as a scan. See what fills a PDF, with our measurements, and the settings that shrink it before you compress.
topic: pdf
datePublished: 2026-12-24
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds:
  - compress-pdf
  - organize-pdf
  - images-to-pdf
  - image-resizer
  - merge-pdf
  - split-pdf
---

Images fill a PDF, not pages of text. A page of text needs about 10 KB, and one photo can need a thousand times as much. So look for the photos and scans first. The best place to make them smaller is the document or scanner that the PDF comes from. If you only have the PDF, compress it.

[Compress PDF](/compress-pdf) does that in the browser. If a form sets a limit in KB, you can enter it there.

## One page, five sizes

We made a PDF with one page of text. Then we turned the same page into the pictures that a scanner would make, and saved each as a PDF:

| The same page | File size |
| --- | --- |
| Real text, saved from a browser | 9 KB |
| Scan, 300 dpi, black and white | 107 KB |
| Scan, 200 dpi, gray | 700 KB |
| Scan, 300 dpi, color | 1.2 MB |
| Scan, 600 dpi, color | 3.2 MB |

A real scan also holds the grain of the paper, so it comes out larger. The order stays the same. Twenty pages in 600 dpi color are over 60 MB, and nobody can read them any better than at 200 dpi.

For letters and invoices, set the scanner to 200 or 300 dpi and to gray. Use black and white if there is only print on the page. Stamps and light pencil can vanish in it, so check them.

## A photo in a document

Next we enlarged a photo to the size that a phone takes, 4,000 × 2,667 pixels, put it into a page, 12 cm wide, and saved a PDF:

| Photo in the page | File size |
| --- | --- |
| As a PNG file | 17.7 MB |
| As a JPEG file | 1.05 MB |
| JPEG, reduced to 300 dpi | 113 KB |
| JPEG, reduced to 150 dpi | 47 KB |
| JPEG, reduced to 96 dpi | 29 KB |

Making the photo small on the page does not make it small in the file. At 12 cm, the original has about 850 dots per inch, and a good printer uses 300. Everything above that is weight that nobody sees.

The PNG is the other trap. It keeps every pixel exactly, which is right for a screenshot and wasteful for a photo. A photo that was pasted from the clipboard is often stored like that.

## Make it smaller at the source

1. **Resize photos before you insert them.** For half a page, 1,200 pixels in width are enough. The [Image Resizer](/image-resizer) does it.
2. **Insert photos as JPEG** and screenshots as PNG. More on this in [which image format to use](/guides/image-formats).
3. **Export with the right setting.** Word has "Minimum size (publishing online)" in the dialog for saving a PDF. LibreOffice lets you reduce the image resolution there.
4. **Don't print to PDF and scan to PDF** what already exists as a file. A scan of a printed page is a picture and is over 10 times larger than its text.

## If you only have the PDF

[Compress PDF](/compress-pdf) reduces the images and leaves text sharp. Medium keeps 150 dpi, which is fine on a screen and for an office printer. If an upload form has a limit, enter it and let the page find the setting.

Compression can't do much in these cases:

- **The PDF is all text.** There is nothing large in it.
- **It was compressed before.** The second time only makes the images worse.
- **It has hundreds of pages.** Take out what the reader doesn't need with [Organize PDF](/organize-pdf).

## How small does it have to be?

A personal Gmail account can send attachments of up to 25 MB in total. An attachment grows by about a third on its way, because email turns files into text, so stay below 18 MB when the other side has a limit of 25. Many offices accept less. Above that, send a link to the file.

For a page of text that people will read on a screen, 200 KB is plenty. If a form asks for less than 100 KB for a scan, use black and white and one page per file.

## References

- [Google: Gmail attachment size limit](https://support.google.com/mail/answer/6584)
- [Microsoft: save or convert to PDF](https://support.microsoft.com/en-us/office/save-or-convert-to-pdf-d85416c5-7d77-4fd6-a216-6f4bf7c7c110)
- [LibreOffice: export as PDF](https://help.libreoffice.org/latest/en-US/text/shared/01/ref_pdf_export_general.html)
