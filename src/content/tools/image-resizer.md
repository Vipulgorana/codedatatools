---
headings:
  definition: Pixels, percent or a fixed shape?
  steps: How to resize an image
  examples: One photo, two sizes, and an icon
  options: Size, proportions and format
showExampleSizes: false
definition: |-
  If a website or a form tells you a width, enter it in pixels. A percentage is handier for a folder of pictures in different sizes, and the common sizes are there for things with a fixed shape, such as a square profile picture.

  Images only get smaller unless you turn off Do not enlarge. A bigger version has more pixels but no more detail, so it just looks soft.
steps:
  - Choose, drop or paste one or more images.
  - Enter a Width, a Height or both. You can also pick a common size or type a percentage.
  - If the shape doesn't match, use Proportions to decide whether the image is fitted inside, cropped or stretched.
  - Download one image, or all of them in a ZIP file. The new size becomes part of the file name.
examples:
  - title: A photo for a blog column
    input: image=4032x3024 width=1200
    shown: Photo of 4032 × 3024 px, Width set to 1200
    note: The height follows by itself, because only the width is set.
  - title: The same photo as a square
    input: image=4032x3024 width=1080 height=1080 fit=crop
    shown: Photo of 4032 × 3024 px, Width 1080 and Height 1080, Fill and crop
    note: The left and right edges are cut off, since Fill and crop uses the middle of the image.
  - title: A small icon that should become large
    input: image=64x64 width=512
    shown: Icon of 64 × 64 px, Width set to 512
    note: Nothing changes while Do not enlarge is on. If you really need the larger file, turn it off.
options:
  - name: New size
    description: Width and Height in pixels. A side that you leave empty follows from the other.
  - name: Common size
    description: Fills in the width and height, for example for a square post or a Full HD screen.
  - name: Or in percent
    description: 50 makes both sides half as long. It takes the place of the width and height.
  - name: Proportions
    description: Matters once both sides are set. Fit inside keeps the whole image, so one side may end up shorter. Fill and crop gives you the exact size and cuts off what doesn't fit. Stretch also gives the exact size, but distorts the image.
  - name: Save as
    description: The same format, JPEG, PNG or WebP. GIF, BMP and ICO files become PNG.
  - name: Do not enlarge
    description: Leaves images alone if they are already smaller than the size you chose.
errorReference:
  - code: RESIZE_NO_SIZE
    description: There is neither a width, a height nor a percentage.
  - code: RESIZE_TOO_LARGE
    description: The result would have more than 50 million pixels or a side above 16,384 pixels.
faq:
  - question: What is the right image width for a website?
    answer: Twice the width at which it is shown, so that it stays sharp on phones and modern laptops. For a 700 pixel column, that's about 1,400 pixels.
  - question: Do I lose quality when I make an image smaller?
    answer: You lose fine detail, because there are fewer pixels to hold it, but at the new size the image normally looks sharp. What you can't do is enlarge it again later and get the detail back.
  - question: How many pixels do I need for a print?
    answer: Multiply the inches by 300, so a 6 × 4 inch print needs 1,800 × 1,200 pixels. Posters that people see from a few steps away get by with half of that.
  - question: Which part does Fill and crop keep?
    answer: The middle, with the same amount cut from both sides. If your subject is near an edge, cut the part you want with Crop Image first.
relatedGuideIds: [upload-size-limits, image-formats, a4-size-in-pixels, pdf-file-size]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## The same photo in a square

Here a photo of 600 × 400 pixels was given a width and a height of 300, once with each setting under Proportions:

<div class="cdt-pictures">
  <figure>
    <img src="/examples/resize-fit.webp" width="300" height="200" alt="Whole photo of an espresso cup on a red saucer, wider than high" loading="lazy" decoding="async" />
    <figcaption>Fit inside: 300 × 200, nothing lost</figcaption>
  </figure>
  <figure>
    <img src="/examples/resize-crop.webp" width="300" height="300" alt="The espresso cup in a square, with the sides of the table cut off" loading="lazy" decoding="async" />
    <figcaption>Fill and crop: 300 × 300, sides cut off</figcaption>
  </figure>
  <figure>
    <img src="/examples/resize-stretch.webp" width="300" height="300" alt="The espresso cup squeezed into a square, so the cup is too narrow" loading="lazy" decoding="async" />
    <figcaption>Stretch: 300 × 300, the cup is too narrow</figcaption>
  </figure>
</div>

Photo: Rachel Michetti, CC0

## Pixels are not file size

Forms often limit both, and it's easy to mix them up. "At most 1,000 pixels wide" is something you can fix here. "At most 200 KB" is about the size of the file, which also depends on what's in the picture and on the quality. Resize first, then set the limit in the [Image Compressor](/image-compressor).

DPI is something else again. It's only a note in the file that tells a printer how close together to put the pixels, so changing it doesn't change the picture.

For an app icon, start from an SVG if you have one. [SVG to PNG](/svg-to-png) can draw it sharply at any size.

## Resizing troubleshooting

**The result is not the exact size I entered.** Fit inside keeps the proportions, so one side can be shorter. Choose **Fill and crop** if the size has to be exact.

**People look too wide or too thin.** Stretch is on. Either of the other two settings fixes it.

**The image did not change.** It's already smaller than the size you entered, and Do not enlarge is on.

**The file is larger than before.** The original was compressed harder. Resized images are saved with a quality of 90.

**A photo that was on its side now stands upright, or the other way round.** Phones store the rotation as a note in the file. The page applies it, and the new file no longer needs the note.

## Limits and privacy<span id="limits-and-resource-protection"></span>

You can add up to `30` images of `50 MB` and 50 million pixels each. A result can have the same number of pixels, with sides of up to 16,384. Everything happens in your browser, so the images are not sent to our servers. The new files don't contain the camera details or GPS position of the original.
