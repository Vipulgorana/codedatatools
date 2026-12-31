---
headings:
  definition: "What this tool does"
  steps: "Make a passport photo"
  examples: "Sizes and copies"
  options: "Settings"
showExampleSizes: false
definition: "This tool cuts your photo to an exact print size and sets it to 300 DPI. It can also tile copies on a 6 × 4 inch print, which a photo counter prints cheaply.\n\nIt does not change your face or background and does not check official rules. Read the rules of the office you apply to before you print."
steps:
  - "Choose a photo taken in front of a plain wall in even light."
  - "Pick the photo size your form asks for."
  - "Move and resize the frame around your head and shoulders."
  - "Download the single photo or the print sheet."
examples:
  - title: "The common 35 × 45 mm size"
    input: "size=35x45"
    shown: "Photo size 35 × 45 mm"
    note: "Eight copies fit on one print."
  - title: "The square 2 inch size"
    input: "size=51x51"
    shown: "Photo size 2 × 2 inch (51 × 51 mm)"
    note: "Two copies fit on one print."
options:
  - name: "Photo size"
    description: "Five common sizes."
  - name: "Download print sheet"
    description: "Copies with thin lines to cut along."
errorReference:
  - code: PHOTO_UNKNOWN_SIZE
    description: "The size is not one of the list."
faq:
  - question: "Will my application accept the photo?"
    answer: "That depends on the office. Check its rules for size, background, expression and age of the photo."
  - question: "Can it remove the background?"
    answer: "No. Stand in front of a plain, light wall."
  - question: "How should I print the sheet?"
    answer: "At actual size on 6 × 4 inch photo paper, without fit to page."
relatedGuideIds: [upload-size-limits]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Sizes in pixels at 300 DPI

Online forms often ask for pixels instead of millimeters.

| Print size | Pixels | Copies on a 6 × 4 inch print |
| --- | --- | --- |
| 25 × 35 mm | 295 × 413 | 12 |
| 33 × 48 mm | 390 × 567 | 8 |
| 35 × 45 mm | 413 × 531 | 8 |
| 50 × 70 mm | 591 × 827 | 2 |
| 2 × 2 inch | 600 × 600 | 2 |

If a form also limits the file size in KB, make the photo here and then bring it under the limit with the [Image Compressor](/image-compressor).

## Printing troubleshooting

**The printed photo has the wrong size.** The printer scaled it. Turn off any fit or fill option.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The photo stays on your device and is not sent anywhere. Files up to `50 MB` and 50 million pixels.
