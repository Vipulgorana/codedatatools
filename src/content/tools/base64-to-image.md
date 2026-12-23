---
definition: See and download the image inside a Base64 string. Base64 to Image accepts plain Base64, a data URI, an <img> tag or a CSS url() rule, works out the real format from the decoded bytes and saves the file with the matching extension.
steps:
  - Paste the text into Input Base64 or data URI, upload a text file, or click Sample.
  - Click Convert to Image or press Ctrl/⌘+Enter.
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
  - name: Auto-process on input
    description: Off on first visit. When it is on, the image appears shortly after you paste up to 512 KiB of text.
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
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
---

## Common use cases

- Looking at an image from an API response, a log entry or a database field.
- Getting an icon out of a stylesheet or a saved HTML page.
- Checking whether a data URI is labelled with the correct type.

## What happens to the input

The tool looks for the first `data:` address and reads up to the closing quote, bracket or angle bracket. If there is none, the whole text is treated as Base64. Line breaks and spaces are ignored, and both the standard and the URL-safe alphabet are accepted.

## Common errors and troubleshooting

- **The data URI is not Base64:** Decode an address such as `data:image/svg+xml,%3Csvg…` with URL Decoder to get the SVG code.
- **An invalid character is reported:** JSON may write a slash as `\/`. Remove the backslashes, or parse the JSON first.
- **The data is not an image:** Text that starts with `JVBERi0` is a PDF, and `UEsDB` is a ZIP or Office file. Base64 Decoder can save both.
- **The browser cannot show the image:** The first bytes are correct, but later data is damaged or missing.

## Limits and resource protection

- Up to `15 MiB` of text is accepted, which is an image of about `11 MiB`. Above `128 KiB` the work runs in a Web Worker with **Cancel** and a `30 s` timeout.
- There is no preview above 50 million pixels, because a small file can claim a huge size and use up the memory of the browser. You can still download it.
