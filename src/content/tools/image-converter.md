---
headings:
  definition: Which image format should you convert to?
  steps: How to convert images
  examples: What changes between two formats
  options: Format, quality and background
showExampleSizes: false
definition: |-
  JPEG for photos that have to open everywhere. PNG for screenshots, logos and anything with transparent parts. WebP for a website, because it is usually the smallest of the three and every current browser shows it.

  Open one image or a whole set, choose the format and save the results one by one or together in a ZIP file.
steps:
  - Select Choose images, drop files on the page, or paste a copied image.
  - Choose the format under Convert to.
  - For JPEG or WebP, change Quality if the file is too large or looks rough. Switch between Result and Original to compare.
  - Save one image with the button in its row, or all of them with Download all (ZIP).
examples:
  - title: A logo from PNG to JPEG
    input: 'from=png to=jpeg'
    note: 'A logo without a background gets a white box around it. Keep PNG or use WebP if it has to sit on a colored page.'
  - title: A download in WebP that a program will not open
    input: 'from=webp to=png'
    note: 'PNG adds no further loss, but it cannot bring back detail that the WebP file already dropped.'
  - title: An animated GIF
    input: 'from=gif to=webp'
options:
  - name: Convert to
    description: 'JPEG, PNG or WebP. The names of the files stay the same, with the new extension.'
  - name: Quality
    description: '10 to 100, for JPEG and WebP. PNG has no such setting.'
  - name: Background
    description: 'White or black, for transparent parts in a JPEG.'
errorReference:
  - code: CONVERT_UNKNOWN_FORMAT
    description: 'The format cannot be read or written here. HEIC, TIFF and camera RAW files are not supported.'
faq:
  - question: Is JPG the same as JPEG?
    answer: 'Yes. Old versions of Windows allowed only three letters in a file extension, so .jpeg became .jpg. The content is the same.'
  - question: Does converting JPG to PNG improve the picture?
    answer: 'No. The PNG keeps the JPEG exactly as it looks now, marks and all, in a file that is often several times larger. It is worth doing only before you edit the image further.'
  - question: Why is there no conversion to AVIF?
    answer: 'Browsers can show AVIF images but have no function to write them. A page would have to load a large extra program for it.'
  - question: Are the photos uploaded for the conversion?
    answer: 'No. Your browser opens and writes the files itself, which is also why a large set depends on the speed of your device.'
relatedGuideIds: [image-formats]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Transparency, animation and hidden data

**Transparency** exists in PNG, WebP, GIF, AVIF and ICO, but not in JPEG. That is why a cut-out product photo suddenly has a white rectangle.

**Animation** is lost. The result shows one picture of an animated GIF or WebP.

**Photo details** such as the camera, the date and the GPS position are not copied to the new file. That is useful before you publish a photo, and a reason to keep the original.

**Colors** are written in sRGB, the color space of the web. Very strong colors from a recent phone can look slightly calmer.

## Image conversion troubleshooting

**An iPhone photo is refused.** It is a HEIC file, which most browsers cannot open. In the Photos app, copy the picture and paste it here, or export it as JPEG first.

**WebP is missing from the list.** Safari can show WebP but not write it. Use Chrome, Edge or Firefox for that direction.

**The new file is larger.** The old format was the better fit. A screenshot grows as a JPEG at high quality, and a photo grows as a PNG.

**An SVG is refused.** It has no pixels until you choose a size. [SVG to PNG](/svg-to-png) asks for one.

If the format is fine and only the size of the file is the problem, use the [Image Compressor](/image-compressor).

## Limits and data handling<span id="limits-and-resource-protection"></span>

You can add up to `30` images of `50 MB` and 50 million pixels each. Some browsers, mostly on phones, stop at a lower number of pixels and the page then says so. Images are processed in your browser and are not sent to our servers. They are gone when you close the page.
