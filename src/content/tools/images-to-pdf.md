---
headings:
  definition: When a PDF is better than loose images
  steps: How to turn images into a PDF
  examples: How large an image is on the page
  options: Page size, margin and file size
showExampleSizes: false
definition: |-
  A form asks for one file, and you have six photos of a contract. Put them into a PDF and they stay together, in order, and print one per page.

  The preview shows you the paper, the margin and the position of each image before you download.
steps:
  - Select Choose images, drop files on the page, or paste a screenshot.
  - Put the pages in order with the arrows. The cross removes a page.
  - Choose a page size. A4 and US Letter suit printing, and Same as image leaves no white border.
  - Select Download PDF.
examples:
  - title: A phone photo on A4 with a small margin
    input: image=4032x3024 page=a4 margin=small
    shown: Photo of 4032 × 3024 px on A4, 10 mm margin
    note: The page turns to landscape by itself, because the photo is wide. More than 300 dpi is enough for a sharp print.
  - title: A small screenshot on US Letter
    input: image=800x600 page=letter
    shown: Screenshot of 800 × 600 px on US Letter
    note: The image is stretched to the width of the paper, so text in it will look soft in print.
  - title: A screenshot without a border
    input: image=1920x1080 page=image
    shown: Screenshot of 1920 × 1080 px, page size Same as image
options:
  - name: Page size
    description: A4, US Letter, or Same as image, where 96 pixels become one inch.
  - name: Orientation
    description: Automatic follows the shape of each image. Portrait and Landscape apply to every page. Same as image ignores this setting.
  - name: Margin
    description: None, 10 mm or 20 mm on every side. Many printers can't print on the outer 5 mm.
  - name: Image quality
    description: Full quality, or Smaller file, which limits the longest side to 2,000 pixels and compresses each image as a JPEG.
errorReference:
  - code: PDF_INVALID_SIZE
    description: The size of an image could not be read, so there is no page for it.
  - code: PDF_UNKNOWN_PAGE
    description: The page size, orientation or margin is not one of the choices above.
faq:
  - question: Do the images lose quality in the PDF?
    answer: Most JPEG photos are placed in the PDF as they are, and PNG, GIF and BMP images keep every pixel. WebP and AVIF images, rotated photos and photos with a wide color profile are saved again as JPEG at high quality.
  - question: Can I search or copy the text in the PDF?
    answer: No, the pages are pictures. You need a program with text recognition (OCR) for that.
  - question: Can I add images to a PDF that I already have?
    answer: Yes, in two steps. Make a PDF from the images here, then put both files together with Merge PDF.
  - question: Are my documents uploaded?
    answer: No, the PDF is put together in your browser. The file has no password. Before you email a scan of a passport, add one with Protect PDF.
relatedGuideIds: [a4-size-in-pixels, pdf-file-size, redact-pdf, pdf-sideways]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Before you photograph a document

- Use daylight from the side. A lamp above the phone throws its shadow on the paper.
- Hold the phone parallel to the sheet, so that the edges stay straight.
- Cut the table away with [Crop Image](/crop-image) first, because this page doesn't crop.

## Images to PDF troubleshooting

**The PDF is too large for a form.** Choose **Smaller file** under Image quality. If that isn't enough, bring the photos to about 1,200 pixels with the [Image Resizer](/image-resizer) or set a limit for each one in the [Image Compressor](/image-compressor), then add the new files here.

**An iPhone photo is refused.** HEIC files can't be read here. Turn them into JPEG with [HEIC to JPG](/heic-to-jpg) first.

**The print is cut off at the edge.** Choose a margin, or let the print dialog fit the page to the paper.

**A transparent logo is on white, or a GIF stands still.** That's how it comes out in a PDF made here. The pages are white paper, and they don't play animations.

## Limits and privacy<span id="limits-and-resource-protection"></span>

One PDF can hold up to `100` images of `50 MB` and 50 million pixels each, though your device may run out of memory earlier with many large files. Nothing is sent to our servers. The PDF doesn't contain the camera details or GPS position of your photos, your name or the file names.
