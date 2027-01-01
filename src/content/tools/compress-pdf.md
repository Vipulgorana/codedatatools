---
headings:
  definition: Why a PDF is large
  steps: How to make a PDF smaller
  examples: What happens to an image in the PDF
  options: Size limit and strength
showExampleSizes: false
definition: |-
  It's almost always the images. A phone photo or a scan has far more pixels than you see on the page, and this page reduces them and saves them as JPEG. Text and drawings stay sharp at every setting.

  A PDF that holds only text is usually small already, and there is little to gain.
steps:
  - Choose one or more PDFs.
  - Type the limit of the upload form under Make it smaller than. Without a limit, pick Light, Medium or Strong.
  - Compare Result and Original on the pages with photos and small print.
  - Select Download.
examples:
  - title: A 12-megapixel photo across an A4 page
    input: |-
      image=4000x3000
      page=297 mm
      level=medium
    shown: Photo of 4000 × 3000 px, as wide as a landscape A4 page, Medium
    note: 150 dpi is enough for reading on a screen and for an office printer.
  - title: The same photo with Strong
    input: |-
      image=4000x3000
      page=297 mm
      level=strong
    shown: The same photo, Strong
    note: Fine on a phone, but soft in print.
options:
  - name: Make it smaller than
    description: The largest file you accept in KB, with 1 KB as 1,000 bytes. Stronger settings are tried one after the other until the file fits. Leave it empty if there is no limit.
  - name: Or pick a strength
    description: "Light keeps images at up to 220 dpi, Medium at 150 dpi and Strong at 96 dpi. The JPEG quality also goes down with each step."
  - name: Pages as pictures if needed
    description: The last resort when a limit can't be met otherwise. Every page becomes one JPEG image.
errorReference:
  - code: PDF_UNKNOWN_LEVEL
    description: The compression is not Light, Medium or Strong.
faq:
  - question: How do I get a PDF under 200 KB?
    answer: Type 200 under Make it smaller than. If the images alone aren't enough and the box under it is ticked, the pages are turned into pictures. For a PDF with many pages even that can fail, so send fewer pages.
  - question: Why did my file stay the same?
    answer: The compressed version would have been larger, so you get your original back. That happens with PDFs that are all text and with scans that were compressed hard before.
  - question: Can I still search the text afterwards?
    answer: Yes, unless the pages were turned into pictures to meet a limit. A note under the file name tells you when that happened.
  - question: Will the print look worse?
    answer: Hardly with Light, slightly with Medium when you look closely. Don't send a PDF made with Strong to a print shop.
relatedGuideIds:
  - upload-size-limits
  - pdf-file-size
  - zip-not-smaller
  - check-file-not-uploaded
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## If the file is still too large

1. Take out pages that nobody asked for with [Organize PDF](/organize-pdf).
2. Scan again at 200 dpi in grayscale. That makes a bigger difference than any compression of a 600 dpi color scan.
3. Cut the PDF into two files with [Split PDF](/split-pdf), if the form lets you upload more than one.

## Compress PDF troubleshooting

**Small print in a scan is hard to read.** To a computer, a scan is a photo of text, so it gets blurry like one. Choose Light.

**"This is as small as it gets here".** The limit is too low for this number of pages, even with the strongest settings. You can still download the result.

**The colors of a photo changed a little.** Photos made for printing (CMYK) are left alone. Others are saved as normal RGB images, which can shift a very bright color.

**It takes long.** Every image is opened and saved again, and with a size limit up to five times. A few hundred scanned pages can need several minutes.

## Limits and privacy<span id="limits-and-resource-protection"></span>

You can add up to `20` files of `100 MB` each. They're compressed on your device and are not sent to our servers. Small images, images with special masks and formats that a browser can't read stay as they are. A PDF that had a password comes out without one.
