---
headings:
  definition: One file, several sizes
  steps: How to make an ICO file
  examples: What's inside the file
  options: Sizes and shape
showExampleSizes: false
definition: |-
  ICO is the icon format of Windows, and browsers still look for a file named favicon.ico in the root folder of every website. One such file holds the same picture in several sizes, and the program picks the one that fits.

  Start from a square picture with at least 256 pixels on each side. JPEG, WebP and the other formats your browser can open work as well as PNG.
steps:
  - Choose your picture.
  - Under Sizes, pick Website for a favicon or Windows for a program or folder.
  - If the picture isn't square, decide whether to add edges or cut the sides.
  - Download the ICO file.
examples:
  - title: For a website
    input: sizes=16, 32, 48
    shown: Website icon with 16, 32 and 48 px
  - title: For a Windows program
    input: sizes=16, 24, 32, 48, 64, 128, 256
    shown: Windows icon with seven sizes
    note: The 256 px picture is compressed as PNG in the real file, so that one gets much smaller than shown here.
options:
  - name: Sizes
    description: Website, Windows, or a single size if a form asks for one.
  - name: If not square
    description: Add edges keeps the whole picture and fills the rest with transparency. Cut sides fills the square.
errorReference:
  - code: ICON_NO_SIZE
    description: No size between 16 and 256 pixels was given.
faq:
  - question: Do I still need favicon.ico?
    answer: It's worth having. Browsers, feed readers and search engines ask for it even when your page names other icons. An SVG or a 180 px PNG for iPhones can be added next to it.
  - question: Where do I put the file?
    answer: In the root folder of the site, so that it opens at example.com/favicon.ico.
  - question: Can I just rename a PNG to .ico?
    answer: Many browsers will show it, but Windows and older programs won't. A real ICO file has its own structure.
relatedGuideIds: [image-formats, white-background-logo]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Adding it to your page

Put this in the head of your HTML:

```html
<link rel="icon" href="/favicon.ico" sizes="32x32" />
<link rel="icon" href="/icon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
```

The second and third lines are optional. If your logo exists as an SVG, [SVG to PNG](/svg-to-png) draws the 180 px version for iPhones.

To change the icon of a Windows folder, right-click it and open Properties, Customize, Change Icon, then pick the downloaded file.

## Making it readable at 16 pixels

A whole logo with a name under it turns into a gray smear at that size. Use only the symbol or the first letter, leave out thin lines, and fill the square to its edges. Look at the result in a real browser tab, on a light and a dark theme.

## Icon troubleshooting

**The browser still shows the old icon.** Icons are cached for a long time. Open the address of the file itself and reload it, or use a private window.

**The icon is blurry.** The picture you started with was too small. The note under the result tells you when that's the case.

**There's a white box around the icon.** The original has a white background. Start from a PNG with transparency.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Up to `30` pictures of `50 MB` each become one ICO file apiece. The icon is put together in your browser, so your logo is not sent to our servers.
