---
headings:
  definition: Which color formats can you convert?
  steps: How to convert a color
  examples: Colors with alpha, a background and OKLCH
  options: Notation and background
showExampleSizes: false
definition: |-
  HEX, RGB, HSL and OKLCH, each with or without an alpha value. You can also enter hwb(), oklab() or a CSS color name such as teal, and you do not have to say which format it is.

  The page also calculates the contrast ratio between your color and a background, so you can see whether text in that color is easy to read.
steps:
  - Type or paste a color, or use Pick color.
  - Copy the row you need. The results change while you type.
  - For the contrast ratio, enter the background that the text will have, or use Pick background.
examples:
  - title: A HEX color
    input: '#0f766e'
    note: 'Each pair of digits is one channel: 0f is 15, 76 is 118 and 6e is 110.'
  - title: Half transparent on a dark background
    input: 'value=rgba(94,234,212,0.5) background=#111827'
    shown: 'rgba(94, 234, 212, 0.5), Background #111827'
    note: 'In HEX the alpha value is a fourth pair of digits. The ratio is calculated from the mixed color that you see, not from the full one.'
  - title: An OKLCH color that sRGB cannot show
    input: 'oklch(70% 0.3 150)'
    note: 'HEX and RGB hold only sRGB colors. The result has the same lightness and hue, with less chroma.'
options:
  - name: RGB and HSL notation
    description: Commas work in every browser and in older tools. Spaces with a slash before the alpha value are the current CSS notation. OKLCH always uses spaces.
  - name: Background for the contrast ratio
    description: Any color that the first field accepts. White is used when the field is empty.
errorReference:
  - code: COLOR_EMPTY_INPUT
    description: 'The Color field is empty.'
  - code: COLOR_INVALID_HEX
    description: 'There are not 3, 4, 6 or 8 digits after the #, or one of them is not 0 to 9 or A to F.'
  - code: COLOR_INVALID_VALUE
    description: 'A function has too few or too many values, a wrong unit, or a mix of commas and slashes.'
  - code: COLOR_UNKNOWN_NAME
    description: 'The word is not one of the 148 CSS color names.'
  - code: COLOR_UNSUPPORTED
    description: 'The format cannot be read here, for example lab(), color(), cmyk() or var().'
  - code: INPUT_TOO_LARGE
    description: 'The text is longer than 200 characters. Enter one color at a time.'
faq:
  - question: How do I convert HEX to RGBA?
    answer: 'Read each pair of digits as a hex number and add the alpha value. #0f766e at 50% is rgba(15, 118, 110, 0.5). In HEX the same color is #0f766e80, because 80 in hex is 128, about half of 255.'
  - question: What contrast ratio does text need?
    answer: 'WCAG level AA asks for 4.5:1, or 3:1 for large text, which means at least 24 px, or about 18.7 px in bold. Level AAA asks for 7:1 and 4.5:1.'
  - question: Why use OKLCH instead of HSL?
    answer: 'In HSL, yellow and blue with the same lightness look very different in brightness. OKLCH follows what people see, so you can change the hue of a palette and keep its contrast about the same.'
  - question: Is the OKLCH value exact?
    answer: 'It is rounded to two decimals for lightness and hue and four for chroma. Converted back to HEX, a channel can differ by 1 out of 255 in rare cases.'
relatedGuideIds: [css-color-formats]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
---

## What each format is good for

| Format | Use it when |
| --- | --- |
| HEX | You copy a color between a design file and CSS |
| RGB | A program or an image library asks for three numbers |
| HSL | You want a lighter or duller version by hand |
| OKLCH | You build a palette, or need colors outside sRGB |

For the CSS around it, use the [CSS Formatter](/css-formatter). To see the colors of a drawing, open it in the [SVG Viewer](/svg-viewer).

## Color troubleshooting

**`rgb(0 0 0 0.5)` is refused.** With spaces, the alpha value needs a slash: `rgb(0 0 0 / 0.5)`.

**`var(--brand)` is refused.** The value of a custom property is in your stylesheet. Copy the color from the computed styles in the developer tools of your browser.

**An OKLCH color looks different on your page.** A wide-gamut screen can show colors outside sRGB, and browsers do not all replace such a color in the same way. HEX and RGB cannot hold it.

## Limits and data handling<span id="limits-and-resource-protection"></span>

A color can have up to 200 characters. CMYK is not supported, because the result depends on the ink and paper. The contrast ratio follows WCAG 2 and does not take the font or its weight into account.

Colors are converted on your device. They are not saved, sent to our servers or put in the address of the page.
