---
headings:
  definition: Pixels, percent or a fixed shape?
  steps: How to resize an image
  examples: One photo in three sizes
  options: Size, proportions and format
showExampleSizes: false
definition: |-
  Enter a width in pixels when a page or a form asks for one. Use a percentage to shrink a set of pictures of different sizes. Choose one of the common sizes when the shape is fixed as well, such as a square profile picture.

  Images are only made smaller unless you allow more. Enlarging adds pixels but no detail.
steps:
  - Choose, drop or paste one or more images.
  - Enter a Width, a Height or both, or select another entry under Size.
  - If the shape does not match, choose under Proportions whether to fit the image inside, crop it or stretch it.
  - Download one image, or all of them in a ZIP file. The new size is part of the file name.
examples:
  - title: A photo for a blog column
    input: 'image=4032x3024 width=1200'
    note: 'Only the width is set, so the height follows.'
  - title: The same photo as a square
    input: 'image=4032x3024 width=1080 height=1080 fit=crop'
    note: 'Fill and crop uses the middle of the image. The left and right edges are cut off here.'
  - title: A small icon that should become large
    input: 'image=64x64 width=512'
    note: 'Do not enlarge is on, so nothing changes. Turn it off if you need the larger file anyway.'
options:
  - name: Size
    description: 'Width and height, Percent, or a common size. In a pair, 0 means that this side follows from the other.'
  - name: Proportions
    description: 'Fit inside keeps the whole image and may leave one side shorter. Fill and crop gives the exact size and cuts what does not fit. Stretch gives the exact size and distorts the image.'
  - name: Save as
    description: 'The same format, JPEG, PNG or WebP. GIF, BMP and ICO files become PNG.'
  - name: Do not enlarge
    description: 'Keeps images that are already smaller than the size you chose.'
errorReference:
  - code: RESIZE_NO_SIZE
    description: 'Width and height are both 0.'
  - code: RESIZE_TOO_LARGE
    description: 'The result would have more than 50 million pixels or a side above 16,384 pixels.'
faq:
  - question: What is the right image width for a website?
    answer: 'Twice the width at which it is shown, so that it stays sharp on phones and modern laptops. A column of 700 pixels needs an image of about 1,400.'
  - question: Do I lose quality when I make an image smaller?
    answer: 'Fine detail goes, because there are fewer pixels to hold it. At the new size the image normally looks sharp. Going back up does not restore it.'
  - question: How many pixels do I need for a print?
    answer: 'Multiply inches by 300. A print of 6 × 4 inches needs 1,800 × 1,200 pixels. Larger prints that are seen from a distance get by with half of that.'
  - question: Which part does Fill and crop keep?
    answer: 'The middle, the same amount on both sides. If the subject is near an edge, crop the picture in a photo app first.'
relatedGuideIds: [image-formats]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Pixels are not file size

A form can limit both. "At most 1,000 pixels wide" is about this page. "At most 200 KB" is about the size of the file, which also depends on the content and the quality. Resize first, then set the limit in the [Image Compressor](/image-compressor).

DPI is a third thing. It is a note in the file that tells a printer how close to put the pixels. Changing it alone does not change the picture.

## Resizing troubleshooting

**The result is not the exact size I entered.** Fit inside keeps the proportions, so one side is shorter. Choose **Fill and crop** for an exact size.

**People look too wide or too thin.** Stretch is on. Choose one of the other two.

**The image did not change.** It is already smaller than the size you entered, and **Do not enlarge** is on.

**The picture stands upright although the photo was on its side, or the other way round.** Phones save a note about rotation. The page applies it, and the new file no longer needs it.

**The file is larger than before.** The original was compressed harder. Resized images are saved with a quality of 90.

A drawing for an app icon should start as an SVG, because it can be drawn sharply at any size with [SVG to PNG](/svg-to-png).

## Limits and data handling<span id="limits-and-resource-protection"></span>

You can add up to `30` images of `50 MB` and 50 million pixels each. A result can have the same number of pixels, with sides of up to 16,384. The images are resized in your browser and are not sent to our servers. Camera details and the GPS position are left out of the new files.
