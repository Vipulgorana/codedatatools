---
headings:
  definition: Which image format should you convert to?
  steps: How to convert images
  examples: What changes between two formats
  options: Format, quality and background
showExampleSizes: false
definition: |-
  Pick JPEG for photos that have to open everywhere, and PNG for screenshots, logos and anything with transparent parts. For your own website, WebP is usually the smallest of the three, and every current browser shows it.

  You can convert one image or a whole set, then save the results one by one or together in a ZIP file.
steps:
  - Select Choose images, drop files on the page, or paste a copied image.
  - Choose the format under Convert to.
  - For JPEG or WebP, change Quality if the file is too large or looks rough. Switch between Result and Original to compare.
  - Save one image with the button in its row, or all of them with Download all (ZIP).
examples:
  - title: A logo from PNG to JPEG
    input: from=png to=jpeg
    shown: logo.png, converted to JPEG
    note: A logo without a background gets a white box around it. Keep PNG or use WebP if it has to sit on a colored page.
  - title: A WebP download that a program will not open
    input: from=webp to=png
    shown: download.webp, converted to PNG
    note: PNG adds no further loss, but it can't bring back detail that the WebP file already dropped.
  - title: An animated GIF
    input: from=gif to=webp
    shown: animation.gif, converted to WebP
options:
  - name: Convert to
    description: JPEG, PNG or WebP. The files keep their names and get the new extension.
  - name: Quality
    description: 10 to 100, for JPEG and WebP. PNG has no such setting.
  - name: Background
    description: White or black, for the transparent parts when you save as JPEG.
errorReference:
  - code: CONVERT_UNKNOWN_FORMAT
    description: This format can't be read or written here. That includes HEIC, TIFF and camera RAW files.
faq:
  - question: Is JPG the same as JPEG?
    answer: Yes. Old versions of Windows allowed only three letters in a file extension, so .jpeg became .jpg. The content is the same.
  - question: Does converting JPG to PNG improve the picture?
    answer: No. The PNG keeps the JPEG exactly as it looks now, marks and all, in a file that is often several times larger. It's only worth doing before you edit the image further.
  - question: Why is there no conversion to AVIF?
    answer: Browsers can show AVIF images but have no function to write them. The page would have to load a large extra program just for that.
  - question: Are the photos uploaded for the conversion?
    answer: No. Your browser opens and writes the files itself, which is also why a large set depends on the speed of your device.
relatedGuideIds: [image-formats, white-background-logo]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Transparency, animation and hidden data

**Transparency** exists in PNG, WebP, GIF, AVIF and ICO, but not in JPEG. That's how a logo suddenly gets a white rectangle:

<div class="cdt-pictures cdt-pictures-tinted">
  <figure>
    <img src="/examples/convert-transparent.webp" width="300" height="200" alt="Our logo on a blue background, which shows through around it" loading="lazy" decoding="async" />
    <figcaption>PNG with a transparent background</figcaption>
  </figure>
  <figure>
    <img src="/examples/convert-jpeg.webp" width="300" height="200" alt="The same logo in a white rectangle on the blue background" loading="lazy" decoding="async" />
    <figcaption>The same file, converted to JPEG</figcaption>
  </figure>
</div>

**Animation** is lost. You get one picture of an animated GIF or WebP.

**Photo details** such as the camera, the date and the GPS position are not copied to the new file. That's what you want before you publish a photo, but keep the original for your own album.

**Colors** are written in sRGB, the color space of the web, so very strong colors from a recent phone can look slightly calmer.

## Image conversion troubleshooting

**An iPhone photo is refused.** It's a HEIC file, which most browsers can't open. In the Photos app, copy the picture and paste it here, or export it as JPEG first.

**WebP is missing from the list.** Safari can show WebP but not write it. Use Chrome, Edge or Firefox for that direction.

**The new file is larger.** The old format was the better fit. Screenshots grow when you save them as a JPEG at high quality, and photos grow as a PNG. If the format is fine and only the file size is the problem, use the [Image Compressor](/image-compressor) instead.

**An SVG is refused.** It has no pixels until you choose a size. [SVG to PNG](/svg-to-png) asks for one.

## Limits and privacy<span id="limits-and-resource-protection"></span>

You can add up to `30` images of `50 MB` and 50 million pixels each. Some browsers, mostly on phones, stop at fewer pixels, and the page tells you when that happens. The images are not sent to our servers, and they're gone when you close the page.
