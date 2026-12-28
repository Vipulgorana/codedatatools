---
headings:
  definition: 'An SVG as an ordinary picture'
  steps: How to convert SVG to PNG
  examples: Example SVG files and PNG sizes
showExampleSizes: false
definition: |-
  Paste SVG code or open an .svg file, choose a size, and download a PNG image. The background can stay transparent, or you can fill it with white or another color.

  An SVG describes shapes, so it has no fixed number of pixels. A PNG does. Choose the size at which you will use the image: the shapes are drawn again at that size and the edges stay sharp.
steps:
  - Drop an .svg file on SVG code, paste the code, or select Sample.
  - Enter a Width or a Height in pixels. The other side follows, so the picture is never stretched. You can also use 1×, 2×, 3× or 4× of the original size.
  - Leave Background on Transparent, or choose White or Other color.
  - Select Download PNG to save the file, or Copy PNG to paste it into another program.
examples:
  - title: App icon
    input: |
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <rect width="64" height="64" rx="14" fill="#1e3a8a"/>
        <path d="M18 34l10 10 18-24" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    note: 'The original size is 64 × 64 pixels. Enter a width of 512 for a store listing or 180 for an Apple touch icon. The corners outside the rounded square stay transparent.'
  - title: Wide logo with a fixed size
    input: |
      <svg xmlns="http://www.w3.org/2000/svg" width="240" height="60" viewBox="0 0 240 60">
        <circle cx="30" cy="30" r="22" fill="#be123c"/>
        <path d="M70 20h150M70 40h100" stroke="#334155" stroke-width="8"/>
      </svg>
    note: 'At 2× the PNG has 480 × 120 pixels. The dark lines are hard to see on a dark page, so choose White as the background if the image will be used there.'
errorReference:
  - code: SVG_EMPTY_INPUT
    description: 'Nothing was entered yet, or the file holds only spaces.'
  - code: SVG_NOT_FOUND
    description: 'The code does not start with an svg element. Other image types cannot be converted here.'
  - code: SVG_WRONG_NAMESPACE
    description: 'The xmlns value of the svg element belongs to something other than SVG.'
  - code: SVG_NO_SIZE
    description: 'Warning. No size and no viewBox were found, so 300 × 150 pixels are used and part of the picture may be cut off.'
  - code: SVG_INVALID_VIEWBOX
    description: 'Warning. The viewBox could not be used, so the drawing may not fill the image.'
  - code: SVG_NOTHING_DRAWN
    description: 'Warning. The PNG will be empty, because the file only defines shapes for other files to use.'
  - code: SVG_TOO_COMPLEX_TO_DRAW
    description: 'References that repeat each other would draw more than 200,000 elements. Remove some of the copies.'
  - code: SVG_SCRIPT
    description: 'Warning. Scripts do not run, so anything they would draw is missing from the PNG.'
  - code: SVG_EXTERNAL_FILE
    description: 'Warning. A picture, font or stylesheet outside the file is missing from the PNG.'
  - code: XML_INVALID_DECLARATION
    description: 'The <?xml …?> line is damaged or not at the very start.'
  - code: XML_INVALID_COMMENT
    description: 'A comment is not closed, or contains two hyphens in a row.'
  - code: XML_INVALID_PI
    description: 'A <?…?> instruction has a wrong name or no end.'
  - code: XML_UNCLOSED_CDATA
    description: 'A CDATA section, often around CSS, has no ]]> at its end.'
  - code: XML_INVALID_CDATA_END
    description: 'The characters ]]> appear in normal text.'
  - code: XML_INVALID_NAME
    description: 'An element or attribute name has a character that is not allowed.'
  - code: XML_INVALID_ATTRIBUTE
    description: 'An attribute has no quotes, no value, or no space before it. JSX such as fill={color} also causes this.'
  - code: XML_DUPLICATE_ATTRIBUTE
    description: 'One element has the same attribute twice.'
  - code: XML_UNBOUND_NAMESPACE
    description: 'A prefix such as inkscape: is used but never declared.'
  - code: XML_UNKNOWN_ENTITY
    description: 'A name such as &nbsp; exists in HTML but not in SVG. Use &#160; instead.'
  - code: XML_INVALID_ENTITY_REF
    description: 'A & is not followed by a valid reference. Write &amp; for the character itself.'
  - code: XML_INVALID_CHARACTER
    description: 'The code contains a control character that XML does not allow.'
  - code: XML_TAG_MISMATCH
    description: 'A closing tag does not match the element that is open.'
  - code: XML_UNCLOSED_TAG
    description: 'The code ends while an element is still open.'
  - code: XML_MULTIPLE_ROOTS
    description: 'There is a second element after </svg>. View one drawing at a time.'
  - code: XML_UNEXPECTED_CONTENT
    description: 'There is text before <svg or after </svg>.'
  - code: XML_UNEXPECTED_EOF
    description: 'The code stops in the middle of a tag.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character pair, usually after a wrong cut.'
  - code: INPUT_TOO_LARGE
    description: 'The file is larger than 5 MiB.'
  - code: INPUT_TOO_DEEP
    description: 'Elements are nested more than 2,500 levels deep.'
  - code: INPUT_TOO_COMPLEX
    description: 'The file has more than 500,000 nodes, or its entities expand to more than 1 MiB of text.'
faq:
  - question: Which PNG size should I choose?
    answer: 'Take the size in CSS pixels at which the image will be shown and double it for sharp screens. An image shown at 200 pixels wide needs a PNG of 400 pixels. For print, multiply the width in inches by 300.'
  - question: Does a PNG lose quality compared with the SVG?
    answer: 'At its own size it looks the same. Enlarging a PNG makes it blurry, because it has a fixed number of pixels. Keep the SVG and make a new PNG when you need a larger one.'
  - question: Why is the font in my PNG wrong?
    answer: 'The browser can only use fonts that are installed on your device or embedded in the file. Convert the text to paths in your drawing program and export the SVG again.'
  - question: Can I make a JPG instead?
    answer: 'Not here. JPG has no transparency and blurs the hard edges of logos and icons, so PNG is the better format for most SVG files.'
relatedGuideIds: [image-formats, svg-not-showing, qr-code-logo-size, white-background-logo]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
---

## Sizes for common uses

| Use | PNG size |
| --- | --- |
| Browser tab icon | 32 × 32 |
| Apple touch icon | 180 × 180 |
| Web app manifest | 192 × 192 and 512 × 512 |
| Preview image for shared links | 1200 × 630 |

A drawing keeps its proportions. If it is square and you need 1200 × 630, change the `viewBox` first so that it has the shape you want. [SVG Viewer](/svg-viewer) shows the current `viewBox` and what else is in the file. To put the finished PNG inside a CSS or HTML file, use [Image to Base64](/image-to-base64).

## PNG troubleshooting

**The PNG is empty.** The shapes may be white. Choose a dark color as the background to check.

**The drawing is cut off.** The file has a `width` and `height` but no `viewBox`, and its shapes reach outside that area. Add a `viewBox` that covers all of them.

**There is a message about `<foreignObject>`.** The SVG has HTML inside, and some browsers refuse to export such a picture. Use another browser, or replace the HTML with SVG `<text>`.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Updates as you type | `512 KiB` |
| Longest side of the PNG | `8,192 pixels` |
| Pixels in total | `16,777,216` (4,096 × 4,096) |

The last limit comes from Safari on phones, which cannot make larger images. It applies in every browser here.

Your browser makes the PNG on your device. Neither the SVG nor the PNG is sent to our servers.
