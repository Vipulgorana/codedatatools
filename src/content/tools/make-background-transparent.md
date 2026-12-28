---
headings:
  definition: Removing one plain color
  steps: How to make a background transparent
  examples: What a setting removes
  options: Color and shades
showExampleSizes: false
definition: |-
  A logo on a white box looks wrong on a colored page. This tool makes that one color see-through and saves the result as a PNG.
  
  It works by color, not by recognizing what is in the picture. A plain background goes cleanly. A street or a room behind a person does not.
steps:
  - Choose, drop or paste an image with a plain background.
  - Leave Color to remove on the corner color, or pick the color yourself.
  - Adjust Similar shades until the edge looks clean on the checkered preview.
  - Download the PNG.
examples:
  - title: A logo on white
    input: |-
      color=#ffffff
      tolerance=12
    shown: White background, Similar shades 12%
  - title: A green screen
    input: |-
      color=#00ff00
      tolerance=35
    shown: Green screen, Similar shades 35%
    note: Real green screens are unevenly lit, so they need a wider range.
  - title: A scanned signature
    input: |-
      color=#f3f4f6
      tolerance=18
    shown: Light gray paper, Similar shades 18%
options:
  - name: Color to remove
    description: The color in the corners, white, black, green screen, or a hex code of your own.
  - name: Similar shades (%)
    description: How far a shade may differ and still count as background.
  - name: Also inside the subject
    description: Off, only areas that reach the edge of the picture are removed. On, the color goes everywhere.
  - name: Save as
    description: PNG, or WebP for a smaller file. Both can be transparent.
errorReference:
  - code: KEY_BAD_COLOR
    description: The color code is not a hex code.
  - code: KEY_NOTHING_FOUND
    description: No area of the picture has the chosen color.
faq:
  - question: Can it cut a person out of a photo?
    answer: No. That needs a model that recognizes people. This tool only removes a color.
  - question: Why did the white in my logo stay?
    answer: It is enclosed by the design. Turn on Also inside the subject to remove it too.
  - question: Why is there a light rim around the edge?
    answer: Edge pixels are a mix of subject and background. Raise Similar shades a few points.
relatedGuideIds: [white-background-logo]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## Before you start

The cleaner the background, the better the edge. A screenshot or an exported logo works with the default. A phone photo of paper usually needs `15%` to `25%`, and even light without shadows.

If only part of the picture matters, [crop it](/crop-image) first. For a signature you still have to write, the [Signature Maker](/signature-maker) gives a transparent file directly.

## Transparency troubleshooting

**Parts of the subject disappeared.** Their color is close to the background. Lower Similar shades, or keep Also inside the subject off.

**The background is still there.** The corners may hold a different color, such as a frame. Pick the color yourself, or crop the frame off.

**It turns white again elsewhere.** JPEG has no transparency. Keep the PNG and insert that file.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Up to `30` images at a time, each at most `50 MB` and 50 million pixels. The pixels are changed on your own device and are not sent to us.
