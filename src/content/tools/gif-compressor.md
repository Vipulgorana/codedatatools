---
headings:
  definition: "Where the size comes from"
  steps: "Compress a GIF"
  examples: "How much each setting saves"
  options: "Settings"
showExampleSizes: false
definition: "An animated GIF stores many pictures. This tool leaves out pixels that barely change from one frame to the next, uses fewer colors and, if you wish, fewer frames or a smaller size. It shows the old and new size so you can judge."
steps:
  - "Choose, drop or paste a GIF."
  - "Pick the compression, size and frames."
  - "Check the preview and download."
examples:
  - title: "Half the width and height"
    input: "width=800\nheight=600\nscale=50"
    shown: "An 800 × 600 GIF at 50% size"
    note: "A quarter of the pixels, the strongest saving."
  - title: "Keep the size"
    input: "width=480\nheight=270\nscale=100"
    shown: "A 480 × 270 GIF at full size"
    note: "Only colors and repeated pixels change."
options:
  - name: "Compression"
    description: "Light keeps 256 colors. Strong keeps 48 and may show grain."
  - name: "Size"
    description: "Keeps or scales down the picture."
  - name: "Frames"
    description: "Dropped frames give their time to the one before, so the speed stays."
errorReference:
  - code: GIFSHRINK_NOT_GIF
    description: "The file is not a readable GIF."
  - code: GIFSHRINK_TOO_LARGE
    description: "Too many pixels over all frames."
faq:
  - question: "Can the new file be larger?"
    answer: "Yes, when the original was already packed well. The change is shown, so keep the original then."
  - question: "Does it keep transparency?"
    answer: "Yes. Half-transparent pixels do not exist in GIF."
  - question: "Are my GIFs uploaded?"
    answer: "No. They are rewritten in your browser."
relatedGuideIds: [gif-file-size]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Quality troubleshooting

**Colors look speckled.** Choose Light or Medium, and get the saving from a smaller size instead.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The GIF is rewritten on your device and is not sent anywhere. Files up to `30 MB`.
