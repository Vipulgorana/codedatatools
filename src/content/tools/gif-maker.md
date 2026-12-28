---
headings:
  definition: Pictures that move
  steps: How to make a GIF
  examples: How long one round takes
  options: Timing, size and playing
showExampleSizes: false
definition: |-
  An animated GIF shows one picture after the other, like a flip book. It plays by itself in chats, e-mails, documentation and on web pages, without a video player.

  It has only 256 colors per frame, so it suits screenshots, drawings and short sequences better than long films.
steps:
  - Choose the pictures, or all frames at once.
  - Put them in order with the arrows.
  - Set the time per image and the width.
  - Watch the preview, then download the GIF.
examples:
  - title: A slide show of five photos
    input: |-
      frames=5
      delay=1500
    shown: 5 pictures, 1500 ms each
  - title: A short how-to from screenshots
    input: |-
      frames=8
      delay=1000
    shown: 8 screenshots, 1000 ms each
  - title: A smooth drawing
    input: |-
      frames=24
      delay=80
    shown: 24 drawings, 80 ms each
    note: About 12 pictures a second already looks like movement.
options:
  - name: Time per image
    description: In milliseconds. Browsers show nothing faster than 20.
  - name: Width
    description: The height follows the shape of the first picture. A smaller width makes a much smaller file.
  - name: Play
    description: Again and again, twice, or once.
  - name: Other shapes
    description: Show all leaves the edges empty, Fill frame cuts off what sticks out.
errorReference:
  - code: GIF_NO_FRAMES
    description: There are no pictures.
faq:
  - question: Can I make a GIF from a video?
    answer: Yes, with Video to GIF. You choose the part of the video there and get the GIF directly. This page is for pictures you already have.
  - question: Why do the colors look grainy or banded?
    answer: GIF allows 256 colors. Smooth skies and gradients suffer most.
  - question: Is there a watermark?
    answer: No. The GIF holds your pictures and nothing else.
relatedGuideIds: [gif-file-size]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Keeping the file small

Three things decide the size: the width, the number of pictures and how detailed they are. Halving the width leaves a quarter of the pixels. For a chat or a readme, 480 pixels is plenty.

If the file is still too heavy, drop every second picture and double the time.

## GIF troubleshooting

**The first round stutters.** The browser is still loading a large file. Make it smaller.

**Parts are cut off.** The pictures have different shapes. Set Other shapes to Show all.

**It says the GIF would be too large.** Many wide pictures add up. Lower Width first.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Up to `100` pictures of `50 MB` each, and 40 million pixels over all frames together. The GIF is built in your browser and your pictures are not sent to our servers.
