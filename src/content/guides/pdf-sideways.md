---
title: 'Why a PDF page opens sideways again'
description: The rotate button in a PDF reader only turns your view. How to save the turn, and why phone photos lie on their side in a PDF, tested with four programs.
topic: pdf
datePublished: 2026-12-25
dateModified: 2026-12-25
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
relatedToolIds: [rotate-pdf, images-to-pdf, organize-pdf]
---

You turn the page, it looks right, you send the file, and the other person sees it sideways. The rotate button of most PDF readers turns only what you see. Adobe says so in its help: "You can't save this change."

To turn the page for everyone, the file itself has to change. Open it in [Rotate PDF](/rotate-pdf), choose the direction and download the new file. In the paid version of Acrobat, the command is under Organize pages, not under View.

## What changes in the file

Almost nothing. Each page of a PDF can have a note that says how to show it. We turned a page of text and compared the two files. Apart from numbering, one line was different:

```text
/Rotate 0     before
/Rotate 90    after
```

The text and images are not touched, so the quality stays the same however often you turn a page. Copied text also comes out as before.

Only quarter turns are possible this way: 90, 180 or 270 degrees. A scan that is crooked by 2 degrees needs a scanner app that redraws the page.

## Photos from a phone

A phone often saves a photo lying on its side, together with a note, the Exif orientation, that tells programs to turn it. Photo apps follow the note. Programs that make PDFs often don't.

We took one upright photo of this kind and turned it into a PDF with four programs:

| Program | Page in the PDF |
| --- | --- |
| img2pdf | Upright |
| ImageMagick (`convert`) | Sideways |
| Pillow | Sideways |
| ReportLab | Sideways |

There was no warning from the three that got it wrong. In each of them, you can turn the photo first:

```sh
convert photo.jpg -auto-orient photo.pdf
```

```python
from PIL import Image, ImageOps

photo = ImageOps.exif_transpose(Image.open("photo.jpg"))
photo.save("photo.pdf")
```

With these lines, the page came out upright. For ReportLab, save the turned photo as a new image and draw that one. [Images to PDF](/images-to-pdf) follows the note by itself.

## Turned in one program, sideways in another

**Images taken out of the PDF are sideways.** The page was turned, not the picture. When we extracted a photo from a turned page with `pdfimages`, it had its old direction.

**The printer turns it back.** Printer drivers rotate pages to fit the paper. Look for "Auto-rotate" or "Orientation" in the print dialog and choose the direction yourself.

**Only some pages are wrong.** Scanners that take both sides often leave every second page upside down. Turn only the even pages by 180 degrees. In a report with wide tables, turn only the wide pages.

**A signature is no longer valid.** Turning a page changes the file. Turn it first and sign afterwards.

## References

- [Adobe: adjusting PDF views](https://helpx.adobe.com/acrobat/using/adjusting-pdf-views.html)
- [Pillow: ImageOps.exif_transpose](https://pillow.readthedocs.io/en/stable/reference/ImageOps.html#PIL.ImageOps.exif_transpose)
- [ImageMagick: -auto-orient](https://imagemagick.org/script/command-line-options.php#auto-orient)
