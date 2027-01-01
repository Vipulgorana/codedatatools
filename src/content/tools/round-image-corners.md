---
headings:
  definition: Rounded, circular or oval
  steps: How to round the corners of an image
  examples: How large the radius gets
  options: Shape, radius and what's outside
showExampleSizes: false
definition: |-
  A screenshot with soft corners looks better in a presentation, and team pages often want portraits in a circle. Pick the shape here and get a PNG whose outside is see-through, so it sits well on any background.

  An image file is always a rectangle. What looks round is a picture with transparent corners.
steps:
  - Choose, drop or paste one or more images.
  - Pick a Shape. For rounded corners, set the Radius too.
  - Leave Outside on Transparent, unless the picture goes to a place that can't show transparency.
  - Download the result.
examples:
  - title: Soft corners for a screenshot
    input: |-
      image=1440x900
      shape=rounded
      radius=3
    shown: Screenshot of 1440 × 900 px, Radius 3%
  - title: A portrait as a circle
    input: |-
      image=1200x1600
      shape=circle
    shown: Portrait of 1200 × 1600 px, cut to a circle
    note: The circle sits in the middle, so 200 px are lost at the top and bottom.
  - title: A button shape
    input: |-
      image=600x200
      shape=rounded
      radius=50
    shown: Banner of 600 × 200 px, Radius 50%
options:
  - name: Shape
    description: Rounded corners and Oval keep the size of the image. Circle takes the largest square from the middle.
  - name: Radius (%)
    description: Compared with the shorter side. App icons use a bit over 20, screenshots look fine with 2 to 4.
  - name: Outside
    description: Transparent, or filled with white or black.
  - name: Save as
    description: PNG, or WebP for a smaller file. JPEG isn't offered because it can't be transparent.
errorReference:
  - code: SHAPE_NO_RADIUS
    description: With a radius of 0, nothing would be rounded.
faq:
  - question: Why do I still see white corners?
    answer: The program that shows the image doesn't support transparency, or it saved the file as JPEG. Check with a colored background in the browser.
  - question: The head is cut off in my circle. What can I do?
    answer: The circle is taken from the middle. Crop the photo to a square around the head first, for example with Crop Image.
  - question: Do I need a round picture for social networks?
    answer: Usually not. They cut your square picture themselves, and a round one can get an ugly edge.
relatedGuideIds: [white-background-logo]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## On your own website, CSS is enough

If you can edit the page, leave the file as it is and let the browser round it:

```css
img {
  border-radius: 12px; /* or 50% for a circle */
}
```

You can change your mind later without making new files. A rounded file is for the places where you can't add CSS, such as slides, e-mails and documents.

For a round website icon, take the result to [PNG to ICO](/png-to-ico).

## Rounded corners troubleshooting

**The file has become much larger.** Photos need a lot of space as PNG. Save as WebP, or shrink the picture first with the [Image Resizer](/image-resizer).

**The corners look different on two images.** The radius follows the shorter side of each picture. Bring them to the same size first.

**A black outside appears after pasting.** Some programs drop transparency from the clipboard. Insert the saved file, or set Outside to White.

## Limits and privacy<span id="limits-and-resource-protection"></span>

At most `30` images at a time, with up to `50 MB` and 50 million pixels each. They are cut on your own device and are not sent to our servers.
