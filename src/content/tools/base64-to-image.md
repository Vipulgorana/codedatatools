---
headings:
  definition: What can you paste to get the image back?
  steps: How to turn Base64 into an image
  examples: A PNG icon and a spacer GIF
  options: Showing the image as you paste
definition: |-
  Plain Base64, a data URI, a whole <img> tag or a CSS rule with url() in it. You don't have to cut the string out first.

  The format comes from the decoded data and not from the label, so a PNG that claims to be a JPEG is still saved as .png.
steps:
  - Paste the text into Input Base64 or data URI, upload a text file, or click Sample.
  - The image appears at once. Only for text above 512 KiB do you have to select Convert to image.
  - Check the preview, the format and the pixel size.
  - Click Download to save the image.
examples:
  - title: A PNG data URI
    input: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAMAAABg3Am1AAAACVBMVEUlY+tdi/D5+/7z3limAAAAaElEQVRIx+2UQQ6AIAwEu/v/Rxu8aAyUTqIHlTnvsAnQRix+jOSGVIz7oKCc4xXlmp8Z7oHOzzv6+cTwCFgwrLBZhRJBtwjO+Krw/LXil+Z/Cf9WPg944vhM863B91LgzbcrbLcu3sAG+mAFG0VQCQIAAAAASUVORK5CYII='
    note: The tool shows the picture itself. This page lists only its type and size.
  - title: Base64 without a data URI prefix
    input: 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
    note: This is the transparent GIF of one pixel that many web pages use as a spacer. Its first characters are enough to identify the format.
options:
  - name: Update as you type
    description: The image appears shortly after you paste up to 512 KiB of text.
errorReference:
  - code: BASE64_EMPTY_INPUT
    description: 'There is no Base64 text, or nothing follows the comma of the data URI.'
  - code: BASE64_INVALID_CHARACTER
    description: 'A character is not part of the Base64 alphabet. Spaces and line breaks are ignored.'
  - code: BASE64_MIXED_ALPHABET
    description: 'The text uses both + or / and - or _, so it probably comes from two different sources.'
  - code: BASE64_INVALID_PADDING
    description: 'The = characters are in the wrong place or there are too many of them.'
  - code: BASE64_INVALID_LENGTH
    description: 'One character is left over at the end, so the text is incomplete.'
  - code: DATA_URI_INCOMPLETE
    description: 'The data URI has no comma between the media type and the data.'
  - code: DATA_URI_NOT_BASE64
    description: 'The data URI holds percent-encoded text instead of Base64. This is common for SVG in CSS.'
  - code: IMAGE_NOT_RECOGNIZED
    description: 'The Base64 is valid, but the decoded file is not a supported image.'
  - code: OUTPUT_TOO_LARGE
    description: 'The decoded file is larger than the decoder allows.'
  - code: BASE64_NON_CANONICAL_PADDING
    description: 'Warning. The last character contains extra bits that are ignored.'
  - code: BASE64_PADDING_ADDED
    description: 'Warning. The = characters at the end were missing and have been added.'
  - code: IMAGE_TYPE_MISMATCH
    description: 'Warning. The data URI names a different image type than the data contains.'
  - code: MORE_THAN_ONE_IMAGE
    description: 'Warning. The input has several images and only the first was converted.'
faq:
  - question: Which image formats work?
    answer: PNG, JPEG, GIF, WebP, AVIF, BMP, ICO and SVG. The preview also depends on your browser, so an older one may not show AVIF. The download still works.
  - question: Why is only half of my picture visible?
    answer: The text was cut off, often by a log viewer or a database column with a length limit. Copy the complete value from the source.
  - question: Is it safe to open an unknown SVG here?
    answer: The preview shows an SVG as a picture, and browsers do not run scripts or load other files in that mode. A downloaded SVG is different. If you open the file directly, its scripts can run.
  - question: Can I convert the image to another format?
    answer: No. You get the original bytes back, so nothing is lost or compressed again.
relatedGuideIds: [inline-images-base64]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## If the text holds more than one image

Only the first one is converted. The page looks for the first `data:` address and reads up to the closing quote or bracket, so to get the third icon out of a stylesheet, paste that rule alone. If there is no `data:` address, the whole text is treated as Base64. Line breaks and spaces don't matter, and URL-safe Base64 works too.

## Base64 image troubleshooting

**The data URI is not Base64.** An address such as `data:image/svg+xml,%3Csvg…` is percent-encoded. The [URL Decoder](/url-decoder) gives you the SVG code.

**An invalid character is reported.** If you copied the text out of JSON, slashes may be written as `\/`. Remove the backslashes, or parse the JSON first.

**The data is not an image.** Text that starts with `JVBERi0` is a PDF, and `UEsDB` is a ZIP or Office file. The [Base64 Decoder](/base64-decoder) can save both.

**The browser cannot show the image.** The first bytes are correct, but something later in the data is damaged or missing.

## Limits and privacy<span id="limits-and-resource-protection"></span>

You can paste up to `15 MiB` of text, which is an image of about `11 MiB`. Text above `128 KiB` is decoded in the background, where you can cancel it and where it stops after `30 s`.

Images above 50 million pixels get no preview, because a tiny file can claim a huge size and use up your browser's memory. You can still download them. The image is not sent to our servers.
