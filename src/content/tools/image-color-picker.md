---
headings:
  definition: How do you find the hex code of a color in a picture?
  steps: How to pick a color
  examples: One pixel and an average
  options: How large an area to read
showExampleSizes: false
definition: |-
  Open the picture and click the color. You get its code as HEX, RGB, HSL and OKLCH, ready for CSS or a design program.

  It also works with a screenshot from the clipboard, which is the quickest way to copy a color from another website. The six main colors of the picture are listed without a click.
steps:
  - Choose, drop or paste an image.
  - Move the mark. The magnifier shows the single pixels around it.
  - Click, tap or press Enter to pick the color.
  - Copy one of the codes, or collect several colors and use Copy picked colors.
examples:
  - title: A single teal pixel
    input: pixels=15,118,110
    shown: One pixel with red 15, green 118 and blue 110
  - title: The average of four pixels in a photo of a wall
    input: pixels=214,205,190;209,201,188;217,206,193;212,204,185
    shown: |-
      Four pixels (red, green, blue):
      214, 205, 190
      209, 201, 188
      217, 206, 193
      212, 204, 185
    note: No two of the pixels are alike. Their average is closer to the color you see.
options:
  - name: Area
    description: One pixel, or the average of 3 × 3, 5 × 5 or 11 × 11 pixels.
errorReference:
  - code: PIXEL_INVALID
    description: A pixel needs three whole numbers from 0 to 255.
faq:
  - question: Why does the same surface give a different code each time?
    answer: Light, shadow and JPEG compression change every pixel a little. Set Area to 5 × 5 or 11 × 11 to even that out.
  - question: Can I pick a color from another website?
    answer: Yes, through a screenshot. Copy part of the screen to the clipboard (Windows + Shift + S, or Control + Command + Shift + 4 on a Mac) and paste it here.
  - question: Is the code the exact brand color?
    answer: A logo in PNG format usually gives you the exact color. A photo of a printed logo doesn't, so look for a style guide in that case.
  - question: How are the main colors chosen?
    answer: Similar pixels are grouped, and the groups are listed by the area they cover. That's why a small but striking detail can be missing.
relatedGuideIds: [css-color-formats]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## From one color to a design

If you want to use the color for text, check its contrast against the background first. The [Color Converter](/color-converter) shows the ratio and which WCAG level it meets.

For a palette, pick the main tone, one light color and one dark color from the same photo. They fit together because the same light fell on them.

## Color picking troubleshooting

**The code differs from the one in my design program.** The program may show another color space, such as Display P3 or CMYK. This page reads the picture in sRGB.

**An edge gives a color that is in neither area.** Edges are blended to look smooth. Move a few pixels into the area and watch the magnifier.

**The code has eight digits.** The place you picked is partly see-through, and the last two digits say how much. The Color Converter accepts these codes too.

**The mark is hard to place with a finger.** Tap near the place, connect a keyboard for single steps, or enlarge the picture in your photo app and paste a screenshot.

## Limits and data handling<span id="limits-and-resource-protection"></span>

The page opens one image at a time, up to `50 MB` and 50 million pixels. It keeps your last `24` picked colors until you clear them or leave. The picture is not sent to our servers.
