---
headings:
  definition: When does an image belong inside the code?
  steps: How to convert an image to Base64
  examples: Two SVG icons as data URIs
  options: Data URI, tag or CSS rule
definition: |-
  When the page has to work as a single file, such as a report you hand to someone, or when a small icon isn't worth a separate request. Some APIs also expect images as Base64 text.

  You get a data URI, plain Base64, a finished <img> tag or a CSS background rule, whichever you want to paste.
steps:
  - Upload or drop an image, paste SVG code into Input image or SVG code, or click Sample.
  - Pick a format under Output as. Data URI is the default.
  - The code appears next to the preview. An image above 512 KiB is converted when you select Convert to Base64.
  - Copy the result, or download it as a text file.
examples:
  - title: A small SVG icon
    input: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#2563eb"/></svg>'
    note: The SVG code is encoded as UTF-8 bytes. The result can be pasted into a browser address bar to look at the icon.
  - title: SVG with an accented letter
    input: '<svg xmlns="http://www.w3.org/2000/svg"><text y="20">Café</text></svg>'
    note: Text outside ASCII stays correct, which is not the case when SVG code is passed to btoa() in JavaScript.
options:
  - name: Output as
    description: Data URI, Base64 only, HTML <img> tag or CSS background. The image data is the same in all four.
  - name: Update as you type
    description: A file is converted as soon as it is loaded, up to 512 KiB.
errorReference:
  - code: IMAGE_NOT_RECOGNIZED
    description: 'The file is not a PNG, JPEG, GIF, WebP, AVIF, BMP, ICO or SVG image, or the pasted text is not SVG code.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: INPUT_TOO_LARGE
    description: 'The image is larger than 10 MiB.'
faq:
  - question: How much larger does an image become?
    answer: About a third. Base64 writes every 3 bytes as 4 characters, and the data URI adds a short prefix. The status bar shows the exact difference for your file.
  - question: Is the image compressed or changed?
    answer: No. The bytes of the file are encoded as they are, including metadata such as the camera model or location in a photo. Remove private metadata before you publish the result.
  - question: When should I not embed an image?
    answer: Leave out photos and any image that appears on several pages. An embedded image is downloaded again with every page that contains it, and the browser can't cache it separately.
  - question: Why does the HTML tag have an empty alt attribute?
    answer: An empty alt marks an image as decoration. If the image carries information, write a short description between the quotes.
relatedGuideIds: [svg-not-showing, inline-images-base64]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## A wrong file name doesn't matter

The type in the data URI comes from the first bytes of the file. A JPEG photo that somebody saved as `photo.png` still gets `image/jpeg`, which is what browsers need. HEIC, TIFF and PDF files are not supported, because most browsers can't show them in a web page.

For an API field, choose **Base64 only**. The other three formats add text around the image data that the API won't expect.

## Embedded image troubleshooting

**The file is not recognized.** Check that it opens in an image viewer. For any other kind of file, use the [Base64 Encoder](/base64-encoder).

**The SVG does not appear in the page.** An embedded SVG needs `xmlns="http://www.w3.org/2000/svg"` on its first element. Code copied from an HTML page often lacks it. [SVG Viewer](/svg-viewer) adds it and shows the drawing.

**The image is blocked on a live site.** The Content Security Policy of that site must allow `data:` under `img-src`.

**The image does not show in an email.** Several email programs remove data URIs. Attach or host the image instead.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Images can be up to `10 MiB`. Above `128 KiB` the work runs in the background, where you can cancel it and where it stops after `30 s`. A result above `512 KiB` is too long to display, but you can still copy or download it, and images above 50 million pixels are converted without a preview. The image is not sent to our servers.
