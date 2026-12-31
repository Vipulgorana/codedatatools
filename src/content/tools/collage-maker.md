---
headings:
  definition: "Photos in one frame"
  steps: "Make a collage"
  examples: "Layouts"
  options: "Settings"
showExampleSizes: false
definition: "Choose a shape, add your photos, and the tool shares the space between them. Each photo fills its place, so the edges are trimmed where the shapes differ. No watermark is added."
steps:
  - "Add two or more photos."
  - "Move them into the order you want."
  - "Choose shape, columns and border, then download."
examples:
  - title: "Four photos in a square"
    input: "photos=4\nshape=square"
    shown: "Four photos, Square (1:1)"
    note: "Two rows of two."
  - title: "Three photos for a story"
    input: "photos=3\nshape=story\ncolumns=1"
    shown: "Three photos, Story (9:16), 1 column"
    note: "One below the other."
options:
  - name: "Shape"
    description: "Square, 4:5, 9:16 or 16:9."
  - name: "Columns"
    description: "Automatic, or one to five."
  - name: "Border"
    description: "Width and color of the space around the photos."
errorReference:
  - code: COLLAGE_TOO_FEW
    description: "Fewer than two photos."
faq:
  - question: "How is it different from Merge Images?"
    answer: "Merge Images keeps each picture whole. A collage trims them to fill a fixed shape."
  - question: "Can I choose which part of a photo shows?"
    answer: "The middle is kept. Crop the photo first if something important is near an edge."
  - question: "Are the photos uploaded?"
    answer: "No. The collage is drawn in your browser."
relatedGuideIds: [image-formats]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Layout troubleshooting

**A head is cut off.** Change the number of columns, or crop that photo to the shape you need first.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Up to `30` photos of `50 MB` each. They are joined on your device and are not sent anywhere.
