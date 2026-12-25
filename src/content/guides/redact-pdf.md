---
title: 'A black box in a PDF does not remove the text'
description: We covered an account number in a PDF with a black box and copied it out again. See which methods really remove text and how to check a file before sending.
topic: pdf
datePublished: 2026-12-24
dateModified: 2026-12-25
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [redact-pdf, crop-pdf, pdf-to-text, pdf-to-jpg, images-to-pdf, organize-pdf, edit-pdf-metadata]
---

Drawing a black rectangle over a line hides it from the eye only. The text is still in the file, and anyone can select it, copy it and paste it into an editor. To remove it for good, delete it in the original document, use a real redaction function, or turn the page into a picture.

## We tried it

We made a PDF with a name and an account number and drew a filled black box over the number. Then we ran `pdftotext`, a free program that writes out the text of a PDF:

```text
$ pdftotext statement.pdf -
Name: Sam Rivera
Account: 4417 2290 1183
```

The number came out as if the box were not there. You don't even need a program for this. Press Ctrl+A and Ctrl+C in a PDF viewer and paste the result, or put the file into [PDF to Text](/pdf-to-text).

Other ways of hiding text did no better:

| What we did | Is the text still in the file? |
| --- | --- |
| Black box over the text | Yes |
| Black text on a black background, saved from Chrome | Yes |
| White text on a white page | Yes |
| Page cropped so that the line is outside | Yes |
| Page saved as a picture and turned into a PDF again | No |

Flattening a PDF does not help either. It draws a box that was a comment into the page, and the text stays below it.

Cropping surprises many people, and that includes our own [Crop PDF](/crop-pdf). It only changes the part of the page that a viewer shows, and the rest stays in the file. The crop can be undone.

## What works

**Change the original.** If you have the Word file or the web page, delete the words or replace them with "[removed]", and export a new PDF. This is the cleanest way, and the rest of the text stays searchable.

**Use a redaction tool.** Adobe Acrobat Pro has one, and so do some other PDF editors. You mark the places first and then have to select **Apply**. Until you do, the marks are only boxes again.

**Turn the page into a picture.** Then there is no text left under the box. [Redact PDF](/redact-pdf) does this in your browser: you draw the boxes, or type a name or number to cover it everywhere, and each page with a box is saved as an image at 200 dpi. The other pages stay as they are.

We covered the account number in our statement this way. `pdftotext` then printed nothing from the first page, neither the number nor the name, and the second page came out as before.

The price is that nobody can search or copy any text on a redacted page, and a screen reader can't read it. Look at every page before you download. A box must be larger than the text, and a number that stands in two places needs two boxes.

Use a solid box and not a blur. Blurred or pixelated numbers can sometimes be worked out, because there are only ten digits to compare them with.

## What else a PDF tells

- **Title and author.** Many programs write your name and the title of the document into the file. [Edit PDF Metadata](/edit-pdf-metadata) shows and removes them.
- **Comments and attachments.** They are easy to miss when the sidebar is closed.
- **The file name.** `offer-final-minus-20-percent.pdf` says something too.

## Check before you send

1. Open the finished file, not the one you were editing.
2. Put it into [PDF to Text](/pdf-to-text) and search the result for the name or number that must not be there.
3. Use the search of the viewer for the same words.
4. Open the document properties.

If the text is in a scan with a text layer, both have to go: the picture of the words and the hidden text behind it. The steps above find the text layer, and your eyes find the picture.

If only certain people should read the file, you don't have to remove anything. [Protect it with a password](/guides/pdf-password-security) and send that by another route.

## References

- [Adobe: removing sensitive content from PDFs](https://helpx.adobe.com/acrobat/using/removing-sensitive-content-pdfs.html)
- [Poppler: pdftotext manual](https://manpages.debian.org/testing/poppler-utils/pdftotext.1.en.html)
