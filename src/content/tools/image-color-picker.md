---
headings:
  definition: How do you find the hex code of a color in a picture?
  steps: How to pick a color
  examples: One pixel and an average
  options: How large an area to read
showExampleSizes: false
definition: |-
  Open the picture, move over the place and click. The code appears as HEX, RGB, HSL and OKLCH, ready for CSS or a design program.

  You can also paste a screenshot straight from the clipboard, so a color on another website is only two steps away. The six main colors of the picture are listed without a click.
steps:
  - Choose, drop or paste an image.
  - Move the mark. The magnifier shows the single pixels around it.
  - Click, tap or press Enter to pick the color.
  - Copy one of the codes, or collect several colors and use Copy picked colors.
examples:
  - title: A single teal pixel
    input: 'pixels=15,118,110'
  - title: The average of four pixels in a photo of a wall
    input: 'pixels=214,205,190;209,201,188;217,206,193;212,204,185'
    note: 'No two of the pixels are alike. Their average is closer to what you see.'
options:
  - name: Area
    description: 'One pixel, or the average of 3 × 3, 5 × 5 or 11 × 11 pixels.'
errorReference:
  - code: PIXEL_INVALID
    description: 'A pixel needs three whole numbers from 0 to 255.'
faq:
  - question: Why does the same surface give a different code each time?
    answer: 'Light, shadow and JPEG compression change every pixel a little. Set Area to 5 × 5 or 11 × 11 to even that out.'
  - question: Can I pick a color from another website?
    answer: 'Yes, through a screenshot. Copy part of the screen to the clipboard (Windows + Shift + S, or Control + Command + Shift + 4 on a Mac) and paste it here.'
  - question: Is the code the exact brand color?
    answer: 'Only if the picture shows it exactly. A logo in PNG format usually does. A photo of a printed logo does not, so look for a style guide in that case.'
  - question: How are the main colors chosen?
    answer: 'Similar pixels are grouped, and the groups are listed by the area they cover. A small but striking detail can be missing for that reason.'
relatedGuideIds: [css-color-formats]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## From one color to a design

A picked color is a start. Before you use it for text, check the contrast against its background. The [Color Converter](/color-converter) shows the ratio and which WCAG level it meets. It also accepts the HEX code with transparency that you get from a half-transparent PNG.

For a palette, pick the main tone, one light color and one dark color from the same photo. They fit together because the same light fell on them.

## Color picking troubleshooting

**The code differs from the one in my design program.** The program may show another color space, such as Display P3 or CMYK. This page reads the picture in sRGB.

**An edge gives a color that is in neither area.** Edges are blended to look smooth. Move a few pixels into the area and watch the magnifier.

**The code has eight digits.** The last two are the transparency. The place you picked is partly see-through.

**The mark is hard to place with a finger.** Tap near the place, connect a keyboard for single steps, or enlarge the picture in your photo app and paste a screenshot.

## Limits and data handling<span id="limits-and-resource-protection"></span>

The page opens one image at a time, up to `50 MB` and 50 million pixels, and keeps the last `24` picked colors until you clear them or leave. The picture is read in your browser and is not sent to our servers.
