---
headings:
  definition: A note for the printer
  steps: How to change the DPI of an image
  examples: The same photo at three settings
  options: Which number to choose
showExampleSizes: false
definition: |-
  A print shop or a journal rejects your picture because it "isn't 300 DPI". Often there's nothing wrong with the picture. The file just says 72, and this number is all they check.

  DPI is a note in the file that says how close together the pixels go on paper. Here you change that note. The pixels stay exactly as they are, and a JPEG isn't compressed again.
steps:
  - Choose your JPEG or PNG files.
  - Pick 300, or another number that was asked for.
  - Read the line below each image. It shows the old value and the size on paper.
  - Download the files.
examples:
  - title: A phone photo at 300 dpi
    input: |-
      image=4032x3024
      dpi=300
    shown: Photo of 4032 × 3024 px at 300 dpi
    note: Larger than A4, so it prints sharply over a full page.
  - title: The same photo at 72 dpi
    input: |-
      image=4032x3024
      dpi=72
    shown: Photo of 4032 × 3024 px at 72 dpi
    note: Every pixel is still there. A layout program would only place it much larger.
  - title: A picture from a website
    input: |-
      image=800x600
      dpi=300
    shown: Web picture of 800 × 600 px at 300 dpi
    note: About as wide as a matchbox is long. For more, you need a larger original.
options:
  - name: DPI
    description: 300 is the usual demand for print. Large posters are fine with 150. Pick Another number for anything else from 1 to 9999.
errorReference:
  - code: DENSITY_NO_NUMBER
    description: The DPI is missing or below 1.
faq:
  - question: Will my image look better at 300 DPI?
    answer: No. It looks the same on every screen. It prints at a different size if the program follows the note.
  - question: How many pixels do I need for a good print?
    answer: Multiply inches by 300. A 4 × 6 inch photo needs 1,200 × 1,800 pixels, and an A4 page 2,480 × 3,508.
  - question: What's the difference between DPI and PPI?
    answer: PPI counts pixels in an image and DPI counts dots of ink. For image files, people say DPI and mean PPI.
  - question: How can I check the DPI of a file?
    answer: Add it here and read the line below the picture. If the file has no value, only the new one is shown.
relatedGuideIds: [a4-size-in-pixels]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## When 300 DPI isn't enough

Some upload forms look at the number, others at the pixels. Take the width of the print in inches and multiply it by 300. If your picture has fewer pixels than that, changing DPI only hides the problem until it comes out of the printer.

Making it larger with an image editor doesn't add detail either. Look for the original photo instead. Messengers shrink pictures, so ask for it by e-mail or as a file.

## DPI troubleshooting

**Windows shows 96 dpi for every PNG.** It does that when a file has no value of its own. After you set one here, it shows that one.

**The shop still says the resolution is too low.** They count pixels. Compare the size on paper below your image with the size you ordered.

**My WebP came back as PNG.** WebP has no place for this number that programs read, so the image is saved as PNG without loss.

## Limits and privacy<span id="limits-and-resource-protection"></span>

`30` files can be changed together, up to `50 MB` and 50 million pixels each. They stay on your device and are not sent to our servers. Unlike the other image tools here, this one leaves the rest of the file alone. Camera details and a GPS position in a JPEG or PNG are kept.
