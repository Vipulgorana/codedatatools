---
headings:
  definition: Turning, straightening and mirroring
  steps: How to rotate an image
  examples: What happens to the size
  options: Angle, corners and mirror
showExampleSizes: false
definition: |-
  A photo lies on its side, a horizon hangs to the left, or a selfie shows text the wrong way round. All three are fixed here, for one picture or a whole folder.

  Quarter turns only move the pixels to a new place. Any other angle has to mix neighboring pixels, which makes fine detail a touch softer.
steps:
  - Choose, drop or paste your images.
  - Under Turn, pick a direction. For a crooked photo, pick Another angle and type the degrees.
  - Set Mirror if left and right should change places.
  - Download one image, or all of them in a ZIP file.
examples:
  - title: A photo turned to the right
    input: |-
      image=4000x3000
      degrees=90
    shown: Photo of 4000 × 3000 px, turned right by 90°
  - title: A horizon that hangs by two degrees
    input: |-
      image=4000x3000
      degrees=2
      corners=cut
    shown: Photo of 4000 × 3000 px, turned by 2°, Corners set to Cut off
    note: A thin strip is lost on every side. That's the price for straight edges.
  - title: The same turn with all of the picture
    input: |-
      image=4000x3000
      degrees=2
      corners=transparent
    shown: Photo of 4000 × 3000 px, turned by 2°, Corners set to Transparent
options:
  - name: Turn
    description: Right or left by a quarter, upside down, or an angle of your own. A minus turns to the left.
  - name: Corners
    description: Appears for your own angle. Cut off gives a clean rectangle. The other choices keep the whole picture and fill the corners it leaves empty.
  - name: Mirror
    description: Left to right shows the picture as in a mirror. Top to bottom turns it over like a reflection in water. Mirroring comes before turning.
  - name: Save as
    description: The format of the original, or JPEG, PNG or WebP.
errorReference:
  - code: ROTATE_TOO_LARGE
    description: Turned by this angle, the image needs more pixels than a browser can draw. Use Cut off or make the image smaller first.
faq:
  - question: Does rotating lower the quality?
    answer: A PNG stays exact with quarter turns. A JPEG is saved again with a quality of 93, and you won't see a difference unless you repeat it many times.
  - question: Why did my photo look right on the phone but not on the website?
    answer: Phones often save a photo sideways, with a note to turn it. Some programs ignore that note. Here the note is applied, and the new file really is upright.
  - question: How do I find the right angle for a horizon?
    answer: Start with 1 or 2 degrees and look at the preview. If the left end is too low, turn to the right, otherwise use a minus.
relatedGuideIds: [image-formats]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Rotate or mirror?

Turning keeps writing readable. Mirroring doesn't, because it swaps two sides. Front cameras show you a mirrored picture while you pose, and some phones save it like that. If the print on a T-shirt runs backwards, set Turn to **Not at all** and Mirror to **Left to right**.

For documents, use [Rotate PDF](/rotate-pdf). It turns single pages and keeps their text.

## Rotating troubleshooting

**The photo was upright before I added it, and now it's turned.** Turn starts at a quarter to the right. Pick **Not at all** if you only want to mirror.

**There are white triangles in the corners.** Your file is a JPEG, which has no transparency. Choose **Cut off**, or save as PNG.

**The file is larger than the original.** The camera or an app had compressed it harder. Run the result through the [Image Compressor](/image-compressor).

## Limits and privacy<span id="limits-and-resource-protection"></span>

Up to `30` images at once, each no larger than `50 MB` or 50 million pixels. Your browser does the turning, and the pictures are not sent to our servers. Camera details and the place where a photo was taken aren't copied to the new file.
