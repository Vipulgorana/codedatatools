---
headings:
  definition: Fewer pixels
  steps: How to resize a video
  examples: Common sizes
  options: Width and shape
showExampleSizes: false
definition: |-
  A 4K phone video is far larger than an email or a course page needs. Pick a width and the height follows, so people and things keep their shape.
  
  The page only makes videos smaller. Enlarging would add size without adding detail.
steps:
  - Choose or drop a video.
  - Pick the Width of the new video.
  - Press Resize video and keep the tab open.
  - Download the result.
examples:
  - title: 4K down to Full HD
    input: |-
      mode=resize
      video=3840x2160
      length=0:30
      megabytes=180
      width=1920
    shown: A 3840 × 2160 video, Width 1920
  - title: Full HD down to 720p
    input: |-
      mode=resize
      video=1920x1080
      length=2:00
      megabytes=240
      width=1280
    shown: A 1920 × 1080 video, Width 1280
    note: Usually the best trade between size and sharpness.
  - title: A vertical phone video
    input: |-
      mode=resize
      video=1080x1920
      length=0:20
      megabytes=40
      width=640
    shown: A 1080 × 1920 video, Width 640
options:
  - name: Width
    description: 1920, 1280, 854, 640 or 426 pixels. A video that is already narrower keeps its width.
  - name: Height
    description: Worked out from the shape of the video, in whole even numbers.
errorReference:
  - code: VIDEO_BAD_RANGE
    description: The start and end times do not describe a part of the video.
  - code: VIDEO_BAD_TARGET
    description: The wanted size is not below the video, or too small for its length.
faq:
  - question: Which width is 480p?
    answer: 854 pixels wide for a video in the usual 16 to 9 shape.
  - question: Can I crop it to a square?
    answer: No. The whole picture is kept and only scaled.
  - question: Does a smaller picture mean a smaller file?
    answer: Yes, the bit rate is lowered along with the size.
relatedGuideIds: [compress-video-for-email]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## Choosing a width

For viewing on phones, `854` is enough. Keep `1280` for slides and screen recordings where small text must stay readable. If you have a size limit instead of a picture size, use [Compress Video](/compress-video).

## Resizing troubleshooting

**Small text is unreadable.** Choose a wider size. Screen recordings lose letters quickly below 1280.

**The new file is not smaller.** The original was already compressed hard. Set a size with the compressor instead.

**The sound is missing.** Some browsers only capture sound from formats they decode fully. Try another current browser.

## Limits and privacy<span id="limits-and-resource-protection"></span>

One video at a time, up to `500 MB`. A large 4K file needs a fairly fast computer to stay smooth. The video is played and recorded by your own browser and is not sent to our servers.
