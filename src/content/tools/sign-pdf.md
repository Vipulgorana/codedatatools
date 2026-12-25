---
headings:
  definition: A signature without a printer
  steps: How to sign a PDF
  examples: How sharp a signature prints
  options: What you can put on a page
showExampleSizes: false
definition: |-
  Somebody sends you a form and wants it back signed. You don't have to print it, sign it and scan it again. Draw your signature here once, drag it to the line, and add the date.

  The result is a picture of your signature on the page. It isn't a digital signature with a certificate, which proves who signed and that nothing was changed since.
steps:
  - Choose the PDF and go to the page to sign.
  - Select Add signature and draw it, or use a photo of your signature on white paper.
  - Drag it to the line and change its size with the dots.
  - Add your name or the date with Add text and Add date.
  - Select Download PDF.
examples:
  - title: A drawn signature at the usual size
    input: |-
      signature=1100x380 px
      width=60 mm
    shown: A signature of 1100 × 380 px, 60 mm wide on the page
  - title: A small photo made large
    input: |-
      signature=320x120 px
      width=90 mm
    shown: A photo of 320 × 120 px, 90 mm wide
    note: Below about 150 dpi, edges look soft in print. Take the photo from closer.
options:
  - name: Add signature
    description: Drawn with a finger, a pen or the mouse, in black or blue. The paper of a photo becomes see-through.
  - name: Add text
    description: One line, for example your name, a place or an X for a box.
  - name: Add date
    description: Today's date as your device writes it. You can change it.
  - name: Put on every page
    description: Copies the selected box, useful for initials.
errorReference:
  - code: PDF_NOTHING_PLACED
    description: No signature or text is on any page yet.
faq:
  - question: Is such a signature valid?
    answer: For many everyday agreements it is, and in the EU a court can't refuse it only because it's electronic. Some contracts need a qualified signature or paper, such as the sale of a house. Ask the person who receives it.
  - question: Is my signature stored?
    answer: No. It's gone when you close or reload the page.
  - question: Can someone copy my signature from the PDF?
    answer: Yes, as they could from a scan. Send signed files only to people who need them.
  - question: Can several people sign?
    answer: One after the other. Send the signed PDF on, and the next person opens it here.
relatedGuideIds: [signature-on-pdf]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## A photo of your signature

Sign with a dark pen on white paper without lines. Hold the phone straight above it, in daylight and without a shadow. The brightest part of the photo is taken as paper, and everything clearly darker becomes ink.

## Sign PDF troubleshooting

**The drawn line is shaky.** A mouse is hard to write with. Open this page on your phone, or use a photo.

**The photo leaves gray spots.** There was a shadow or a crease on the paper. Take it again, or crop the photo before you use it.

**A form has fields to type in, and they're empty here.** Add text writes on top of the page. To use the fields, fill them in your PDF reader first and sign afterwards.

**An older digital signature is reported as broken.** Any change breaks it. In that case, sign with the program that made the first one.

## Limits and privacy<span id="limits-and-resource-protection"></span>

One PDF at a time, up to `100 MB`. The file, the photo and what you draw stay in your browser and are not sent to our servers. Boxes can still be moved in the result with a PDF editor. If that matters, protect the file with a password for changes.
