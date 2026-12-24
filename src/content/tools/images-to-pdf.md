---
headings:
  definition: When a PDF is better than loose images
  steps: How to turn images into a PDF
  examples: How large an image is on the page
  options: Page size, margin and file size
showExampleSizes: false
definition: |-
  A form asks for one file and you have six photos of a contract. A PDF keeps them together, in order, and prints one per page.

  Each image gets its own page. The preview shows the paper, the margin and the position before you download.
steps:
  - Select Choose images, drop files on the page, or paste a screenshot.
  - Put the pages in order with the arrows. The cross removes a page.
  - Choose a page size. A4 and US Letter suit printing; Same as image leaves no white border.
  - Select Download PDF.
examples:
  - title: A phone photo on A4 with a small margin
    input: 'image=4032x3024 page=a4 margin=small'
    note: 'The page turns to landscape by itself, because the photo is wide. More than 300 dpi is enough for a sharp print.'
  - title: A small screenshot on US Letter
    input: 'image=800x600 page=letter'
    note: 'The image is stretched to the width of the paper. Text in it will look soft in print.'
  - title: A screenshot without a border
    input: 'image=1920x1080 page=image'
options:
  - name: Page size
    description: 'A4, US Letter, or Same as image, where 96 pixels become one inch.'
  - name: Orientation
    description: 'Automatic follows the shape of each image. Portrait and Landscape apply to every page. Same as image ignores it.'
  - name: Margin
    description: 'None, 10 mm or 20 mm on every side. Many printers cannot print on the outer 5 mm.'
  - name: Image quality
    description: 'Full quality, or Smaller file, which limits the longest side to 2,000 pixels and compresses each image as a JPEG.'
errorReference:
  - code: PDF_INVALID_SIZE
    description: 'The size of an image could not be read, so there is no page for it.'
  - code: PDF_UNKNOWN_PAGE
    description: 'The page size, orientation or margin is not one of the choices above.'
faq:
  - question: Do the images lose quality in the PDF?
    answer: 'Most JPEG photos are placed in the PDF as they are, and PNG, GIF and BMP images keep every pixel. WebP and AVIF images, rotated photos and photos with a wide color profile are saved again as JPEG at high quality.'
  - question: Can I search or copy the text in the PDF?
    answer: 'No. The pages are pictures. You need a program with text recognition (OCR) for that.'
  - question: Can I add images to a PDF that I already have?
    answer: 'No. This page only makes new PDF files and cannot open one.'
  - question: Are my documents uploaded?
    answer: 'No. The PDF is put together in your browser. That matters for scans of passports and contracts, but the file itself has no password.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Before you photograph a document

- Use daylight from the side. A lamp above the phone throws its shadow on the paper.
- Hold the phone parallel to the sheet, so that the edges stay straight.
- Crop the table away in the photo app first. This page does not crop.

## The PDF is too large for a form

Choose **Smaller file** under Image quality. If the form still refuses it, bring the photos to about 1,200 pixels with the [Image Resizer](/image-resizer) or set a limit for each one in the [Image Compressor](/image-compressor), and add the new files here.

## Images to PDF troubleshooting

**An iPhone photo is refused.** HEIC files cannot be read here. In the Photos app, copy the picture and paste it, or export it as JPEG.

**A transparent logo is on white.** PDF pages are white paper here, so transparent parts show white.

**Only one picture of a GIF appears.** A PDF page does not play an animation.

**The print is cut off at the edge.** Choose a margin, or let the print dialog fit the page to the paper.

## Limits and data handling<span id="limits-and-resource-protection"></span>

One PDF can hold up to `100` images of `50 MB` and 50 million pixels each. Your device may run out of memory earlier with many large files. Camera details and the GPS position are not copied into the PDF, and neither is your name or the name of a file. Nothing is sent to our servers.
