---
headings:
  definition: Keep the part that matters
  steps: How to crop an image
  examples: The largest frame in each shape
  options: Frame, shape and exact pixels
showExampleSizes: false
definition: |-
  Cut away the clutter around a subject, trim the bars off a screenshot, or bring a photo into the shape a website asks for.

  The part inside the frame is saved at its original resolution. Nothing is stretched.
steps:
  - Choose the image.
  - Pick a Shape, or leave it free.
  - Drag the frame and its dots, or type the numbers in pixels.
  - Check the new size below the picture and download.
examples:
  - title: A square from a phone photo
    input: |-
      image=4032x3024
      shape=1:1
    shown: Photo of 4032 × 3024 px, Square
  - title: A tall post
    input: |-
      image=4032x3024
      shape=4:5
    shown: Photo of 4032 × 3024 px, Portrait 4:5
  - title: A video thumbnail
    input: |-
      image=4032x3024
      shape=16:9
    shown: Photo of 4032 × 3024 px, Wide 16:9
options:
  - name: Shape
    description: Free, as the image, square, 4:5, 4:3, 3:2, 16:9 or 9:16. A fixed shape keeps its proportions while you drag.
  - name: Left, Top, Width and Height
    description: In pixels of the original. Type them when a form asks for exact sizes.
errorReference:
  - code: CROP_UNKNOWN_SHAPE
    description: The shape in the example is not one of the list.
faq:
  - question: Does cropping lower the quality?
    answer: The kept pixels are the same. A JPEG is saved again with a quality of 93, which you won't notice.
  - question: Can I crop to a circle?
    answer: Crop to a square here, then use Round Image Corners.
  - question: Is the cut part gone?
    answer: Yes. It isn't hidden in the new file. Your original stays as it was.
  - question: Can I enlarge the result?
    answer: Cropping doesn't add pixels. Image Resizer can scale it, without adding detail.
relatedGuideIds: [upload-size-limits]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Where to put the frame

Leave some room in the direction a person looks or a car drives, and put the important point a third of the way in rather than dead center. For profile pictures, the face can fill most of the square, with the eyes above the middle.

Crop first and resize afterwards. You keep as many real pixels as possible that way.

## Cropping troubleshooting

**The result is smaller than I need.** The frame holds too few pixels. Make it larger, or start from the original photo instead of a copy from a chat.

**I can't move the frame on my phone.** Drag inside it with one finger. To scroll the page, swipe outside the frame.

**The format changed.** GIF, BMP and ICO files are saved as PNG.

## Limits and privacy<span id="limits-and-resource-protection"></span>

One image of up to `50 MB` and 50 million pixels. It's cut in your browser and is not sent to our servers. Camera and location data are not copied to the new file.
