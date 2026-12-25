---
headings:
  definition: Hide before you share
  steps: How to blur part of an image
  examples: How coarse the squares get
  options: Boxes, ways and strength
showExampleSizes: false
definition: |-
  A screenshot with a customer's name, a street photo with faces, a car with its plate: cover those parts before the picture leaves your hands.

  The pixels under each box are replaced in the file you download. There's no layer that someone could lift off.
steps:
  - Choose the image.
  - Drag over each part you want to hide, or select Add box.
  - Pick Blur, Large squares or Black box, and a strength.
  - Look closely at the preview, then download.
examples:
  - title: A name in a screenshot
    input: |-
      part=300x40
      strength=50
    shown: A line of 300 × 40 px, Medium strength
  - title: A face
    input: |-
      part=400x500
      strength=50
    shown: A face of 400 × 500 px, Medium strength
  - title: The same face, strong
    input: |-
      part=400x500
      strength=90
    shown: A face of 400 × 500 px, Strong
options:
  - name: Add box and Remove box
    description: Place as many boxes as you need. Delete on the keyboard removes the selected one.
  - name: Hide with
    description: Blur is soft, Large squares is the classic pixel look, Black box leaves nothing at all.
  - name: Strength
    description: Sets the size of the squares in relation to each box. Blur starts from squares as well.
errorReference:
  - code: HIDE_NO_SIZE
    description: There is no box.
faq:
  - question: Can a blur be undone?
    answer: Weak blurs and fine pixel patterns sometimes can, especially for text and numbers. For passwords, account numbers or IDs, use Black box.
  - question: Are faces found automatically?
    answer: No. You draw each box yourself.
  - question: Does the hidden data stay in the file?
    answer: No. The pixels are overwritten, and camera notes and thumbnails are not copied.
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Make the box generous

Cover a little more than the thing itself. The edges of letters, a shirt logo or a reflection in a window can be enough to tell who or what it was. Then zoom into the downloaded file and check once more.

Photos also carry the place where they were taken. This download has none, and [Image Metadata Remover](/remove-image-metadata) shows what your original holds. For documents, [Redact PDF](/redact-pdf) takes text out of the file.

## Blurring troubleshooting

**I can still read it.** Set Strength to Strong or use Black box.

**Dragging scrolls the page on my phone.** A finger scrolls. Select Add box and move it into place.

**The box is hard to grab.** The dots sit outside its corners; drag inside to move it.

## Limits and privacy<span id="limits-and-resource-protection"></span>

One image of up to `50 MB` and 50 million pixels. The work happens in your browser and the picture is not sent to our servers.
