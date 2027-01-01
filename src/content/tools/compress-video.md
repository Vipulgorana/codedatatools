---
headings:
  definition: Under the limit
  steps: How to make a video smaller
  examples: What a wanted size means
  options: The wanted size
showExampleSizes: false
definition: |-
  Upload forms and mail servers often refuse a video by a few megabytes. Type the size you need, and the page records a copy with a bit rate that fits it.
  
  The smaller the number, the softer the picture. At low rates the width is reduced too, which looks better than a blocky large frame.
steps:
  - Choose or drop a video.
  - Pick where you will send it, or type your limit in MB.
  - Press Compress video and wait for as long as the video lasts.
  - Check the size and the picture, then download.
examples:
  - title: For an email attachment
    input: |-
      mode=compress
      video=1920x1080
      length=1:00
      megabytes=150
      target=20
    shown: A one minute video of 150 MB, wanted 20 MB
  - title: For a form with a 50 MB limit
    input: |-
      mode=compress
      video=1920x1080
      length=5:00
      megabytes=400
      target=48
    shown: Five minutes, wanted 48 MB
    note: Ask for a little under the limit, because recorders do not hit the number exactly.
  - title: A very small copy
    input: |-
      mode=compress
      video=1280x720
      length=0:30
      megabytes=30
      target=3
    shown: Thirty seconds, wanted 3 MB
options:
  - name: Wanted size (MB)
    description: The size to aim for. It must be smaller than the video you chose.
  - name: Picture width
    description: Chosen for you from the bit rate that the size allows.
errorReference:
  - code: VIDEO_BAD_RANGE
    description: The start and end times do not describe a part of the video.
  - code: VIDEO_BAD_TARGET
    description: The wanted size is not below the video, or too small for its length.
faq:
  - question: Why is the result a bit over or under?
    answer: The browser decides how strictly it keeps a bit rate. Ask for less if it came out too large.
  - question: Which format do I get?
    answer: MP4 where the browser can record it, otherwise WebM.
  - question: Can I compress several videos at once?
    answer: No. One video is processed at a time, at playing speed.
relatedGuideIds: [compress-video-for-email, zip-not-smaller]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## Getting a better picture at the same size

Trim what nobody needs first with [Trim Video](/trim-video), so that the bits go to the part that matters. A talk or a recording of slides also stands a lower size than sport or water. [Resize Video](/resize-video) is the choice if you care about a set resolution.

## Compression troubleshooting

**The result is far larger than asked.** Some browsers treat the rate loosely. Ask for two thirds of your limit and run it again.

**The target is refused.** A long video has a lower bound. Trim it or split it into parts.

**The picture is very blurry.** The size is too small for the length. Allow more megabytes if the limit lets you.

## Limits and privacy<span id="limits-and-resource-protection"></span>

One video at a time, up to `500 MB`. A long video takes its full length to compress. The video is played and recorded by your own browser and is not sent to our servers.
