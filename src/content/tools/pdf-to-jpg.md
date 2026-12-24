---
headings:
  definition: When a picture works better than a PDF
  steps: How to save PDF pages as images
  examples: How many pixels a page gets
  options: Format, resolution and pages
showExampleSizes: false
definition: |-
  A chat, a slide or a website often can't show a PDF but takes any picture. Each page becomes one image that looks the same as the page.

  The images are made from the page as a whole. If you want the original photo out of a PDF, you get it as it appears on the page, with the text around it.
steps:
  - Choose a PDF.
  - Set the format and the resolution. 150 dpi is fine for reading.
  - Type the pages if you don't need all of them.
  - Look through the result and select Download. Several pages come as a ZIP.
examples:
  - title: An A4 page to read on a screen
    input: |-
      page=210x297 mm
      dpi=150
      count=1
    shown: One A4 page at 150 dpi
  - title: Three pages of a leaflet for a printer
    input: |-
      page=148x210 mm
      dpi=300
      count=12
      pages=1-3
    shown: Pages 1 to 3 of a 12-page A5 leaflet at 300 dpi
    note: Four times as many pixels as at 150 dpi, so the files are much larger.
options:
  - name: Save as
    description: JPEG for photos and scans, PNG for sharp text and drawings, WebP for small files on a website. Safari can't save WebP, so it's missing there.
  - name: Resolution
    description: 96 dpi shows the page at its real size on a screen, 150 dpi is good for reading, 300 dpi is for printing.
  - name: Pages
    description: For example 1-3, 5. Leave it empty for the whole PDF.
errorReference:
  - code: PDF_BAD_PAGES
    description: The text under Pages is not a page or a range, or the PDF has fewer pages.
  - code: PDF_BAD_RESOLUTION
    description: The resolution is below 36 or above 600 dpi.
faq:
  - question: Should I choose JPG or PNG?
    answer: PNG for pages with text, tables and line drawings, because the letters keep clean edges. JPG for scans and photos, where a PNG would be several times larger.
  - question: Can I still copy the text from the image?
    answer: No, a picture has no text in it. Some phones can read text in photos, but it's better to copy it from the PDF.
  - question: Is the background transparent in a PNG?
    answer: No, it's white like paper.
  - question: How do I put the images back into a PDF?
    answer: Use Images to PDF. The new PDF holds pictures, though, so its text can't be searched.
relatedGuideIds: [redact-pdf]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## PDF to JPG troubleshooting

**Letters have gray dots around them.** That's JPEG on sharp edges. Choose PNG or a higher resolution.

**A letter or symbol looks wrong.** The PDF doesn't contain its own font, and a replacement is used. Save the PDF again with "embed fonts" in the program that made it.

**The image is smaller than the resolution promises.** Posters and plans can be larger than a browser can draw. A line under the file name tells you that the size was reduced.

**Filled form fields are empty.** The program that filled the form didn't store how the fields look. Print the form to a new PDF there and convert that one.

## Limits and data handling<span id="limits-and-resource-protection"></span>

Up to `20` files of `100 MB` each can be in the list. Your browser draws the pages, with the same reader that Firefox uses for PDFs, and nothing is sent to our servers. Scripts inside a PDF aren't run. A long PDF at 300 dpi needs a lot of memory, so convert it in parts on a phone.
