---
headings:
  definition: The original instead of a screenshot
  steps: How to get the images out of a PDF
  examples: Which images count
  options: Tiny images
showExampleSizes: false
definition: |-
  A photo in a brochure often has many more pixels than you see on the page. A screenshot loses them, while the file inside the PDF still has them all.

  JPEG photos come out byte for byte as they were put in. Everything else is saved as PNG without loss.
steps:
  - Choose the PDF.
  - Look through the images with the arrows.
  - Select Download. Several images come in a ZIP, named after the page they were found on.
examples:
  - title: A brochure with a logo, two photos and a bullet
    input: images=640x200 4032x3024 1600x1067 12x12
    shown: A PDF with images of 640 × 200, 4032 × 3024, 1600 × 1067 and 12 × 12 px
    note: The smallest one is left out. Tick Also tiny images to get it.
options:
  - name: Also tiny images
    description: Images with a side below 48 pixels, which are often only bullets, lines or shadows.
errorReference:
  - code: PDF_NO_IMAGES
    description: The PDF has no images, or only tiny ones.
faq:
  - question: Why is a chart or a logo missing?
    answer: It's a drawing made of lines and not an image. Save the page with PDF to JPG at 300 dpi and cut the chart out.
  - question: Why does one picture come out in strips?
    answer: Some programs cut large images into bands before they save a PDF. The page puts them together, but the file has only the strips. PDF to JPG gives you the whole picture.
  - question: Are the images free to use?
    answer: Being able to take them out doesn't give you the rights to them. Ask the publisher before you use a photo that isn't yours.
relatedGuideIds: [image-formats]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Extracted images or pictures of pages?

| You need | Use |
| --- | --- |
| The photo alone, as large as possible | This page |
| The page as it looks, with text around it | [PDF to JPG](/pdf-to-jpg) |
| The words | [PDF to Text](/pdf-to-text) |

## Troubleshooting for extracted images

**The colors look flat or too strong.** The image was made for printing in CMYK. It has to be converted for a screen, and that never matches exactly.

**An image is upside down or mirrored.** The PDF stores it that way and turns it on the page. Turn it back in any photo app.

**A logo has a black or white background.** The see-through part of a JPEG is stored apart from it and is left out here. For PNG images it's kept.

**A scan gives one image for each page.** That's correct. The whole page is a photo.

## Limits and privacy<span id="limits-and-resource-protection"></span>

You can add up to `20` PDFs of `100 MB` each. An image that is used on several pages is saved once. The files are opened on your device and are not sent to our servers. Photos may still contain a GPS position or the name of the camera.
