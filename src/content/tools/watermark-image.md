---
headings:
  definition: A name on every photo
  steps: How to add a watermark to photos
  examples: How large the text gets
  options: Text, place, size and strength
showExampleSizes: false
definition: |-
  Write a line of text on your pictures before they go online: your name, a web address, © and the year, or a word like SAMPLE. The text is part of the picture afterwards and travels with it when somebody shares it.

  Size is measured against each picture, so a small and a large photo from the same series get the same look.
steps:
  - Choose all photos that should get the text.
  - Type it under Text.
  - Pick a Position. Repeated covers the whole picture, the others add one line.
  - Adjust Size and Strength until you can read the text without it taking over.
  - Download the photos, together in a ZIP file if there are several.
examples:
  - title: A name in the corner
    input: |-
      image=6000x4000
      text=© Ana Costa
      place=bottom-right
      size=4
    shown: Photo of 6000 × 4000 px, "© Ana Costa" at the bottom right, Size 4%
  - title: SAMPLE all over a preview
    input: |-
      image=1600x1067
      text=SAMPLE
      place=tiles
      size=6
    shown: Photo of 1600 × 1067 px, "SAMPLE" repeated, Size 6%
  - title: A line that would be too long
    input: |-
      image=1080x1920
      text=Photo by Ana Costa, please ask before you use it
      place=center
      size=8
    shown: Upright picture of 1080 × 1920 px, a long sentence, Size 8%
    note: The letters get smaller until the sentence fits.
options:
  - name: Text
    description: One line. Letters of all languages and emoji work, as long as your device can show them.
  - name: Position
    description: A corner, the center, or repeated at a slant.
  - name: Size (%)
    description: Height of the letters compared with the shorter side of the picture.
  - name: Color and Strength
    description: White reads well on most photos. A soft edge around the letters helps on a background of the same color.
errorReference:
  - code: WATERMARK_NO_TEXT
    description: The Text field is empty.
faq:
  - question: Does a watermark stop people from using my photo?
    answer: It makes it less attractive, but it can be cropped or painted over. A repeated text across the subject is harder to remove than a line in the corner.
  - question: Do I need © to own the copyright?
    answer: In most countries, no. You have it as soon as you take the photo. The line tells people whom to ask.
  - question: Can I use my logo?
    answer: Not here yet, only text.
  - question: Can I take the text off again?
    answer: No, it replaces the pixels below it. Keep your originals.
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Corner or whole picture?

For a portfolio, a small line in a corner with a strength of 60 is enough. It says who made the photo and leaves it nice to look at.

Proofs for a client are another matter. Use **Repeated** with a strength of 25 to 35, and make the picture smaller with the [Image Resizer](/image-resizer) as well. Nobody prints a photo that is 1,000 pixels wide.

For contracts and drafts there is [Watermark PDF](/watermark-pdf).

## Watermark troubleshooting

**I can hardly see the text.** Raise Strength, or change the color. White gets lost in snow and sky.

**The text covers a face.** Try another corner. All photos in one go get the same position, so do the exceptions separately.

**The letters are smaller than I asked for.** The line is too long for the picture at that size. Shorten it.

## Limits and privacy<span id="limits-and-resource-protection"></span>

`30` photos fit in one batch, each up to `50 MB` and 50 million pixels. The text is written in your browser. Your photos are not sent to our servers, and the new files carry no GPS position or camera details.
