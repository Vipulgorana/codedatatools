---
headings:
  definition: "Why HEIC photos do not open"
  steps: "Convert HEIC to JPG"
  examples: "File names"
  options: "Settings"
showExampleSizes: false
definition: "iPhones save photos as HEIC, which takes less room than JPG. Many websites, forms and older computers cannot open it. This tool makes a JPG or PNG copy and leaves the original alone.\n\nThe first photo takes a moment longer, because the decoder has to load."
steps:
  - "Choose or drop up to 30 photos."
  - "Pick JPG or PNG. The photos are converted again when you change it."
  - "Download each one, or all of them as a ZIP file."
examples:
  - title: "A photo from an iPhone"
    input: "IMG_0412.HEIC"
    note: "Becomes IMG_0412.jpg."
  - title: "A HEIF file from a camera"
    input: "holiday.heif"
    note: "The same steps work."
options:
  - name: "Save as"
    description: "JPG for sharing and forms. PNG keeps every pixel and is much larger."
errorReference:
  - code: HEIC_NOT_HEIC
    description: "The file is not a HEIC or HEIF photo."
faq:
  - question: "Are my photos uploaded?"
    answer: "No. They are decoded in your browser."
  - question: "Is the camera information kept?"
    answer: "No. Date, place and camera details are not copied to the new file."
  - question: "How can my iPhone take JPG photos?"
    answer: "In Settings, choose Camera, Formats, then Most Compatible."
relatedGuideIds: [image-formats, upload-size-limits]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## What changes in the copy

| In the HEIC photo | In the new file |
| --- | --- |
| The picture | Saved as JPG at quality 92, or as PNG |
| Date, place and camera details | Not copied |
| File name | The same, ending in `.jpg` or `.png` |
| A Live Photo | One still picture |

The original file on your phone or computer is not touched, so keep it if you may need the date or the place later.

## Before you upload to a form

Many forms limit the file size or the width and height, and a phone photo is often over both. Convert it first, then use the [Image Resizer](/image-resizer) to set the pixel size or the [Image Compressor](/image-compressor) to bring the file under a size in KB.

## Conversion troubleshooting

**A photo cannot be read.** Send the original file, not a preview from a chat app. Live Photos convert as one still picture.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The photos are read in your browser and are not sent anywhere. Up to `30` photos of `50 MB` each.

Decoding uses [heic-to](https://github.com/hoppergee/heic-to) with libheif, free software under the [LGPL-3.0 license](https://www.gnu.org/licenses/lgpl-3.0.html). Its source code is available at that link.
