---
headings:
  definition: One part, kept
  steps: How to trim a video
  examples: How start and end work
  options: Times and quality
showExampleSizes: false
definition: |-
  Most clips have a few seconds too many at the beginning or the end. Type where the part you want starts and ends, and save just that.
  
  Times can be written as seconds or as minutes and seconds, such as 75 or 1:15.
steps:
  - Choose or drop a video.
  - Play it and note where your part starts and ends.
  - Type the two times and press Trim video.
  - Download the result.
examples:
  - title: Cut off the first seconds
    input: |-
      mode=trim
      video=1920x1080
      length=1:00
      megabytes=120
      start=0:04
      end=1:00
    shown: From 0:04 to the end of a one minute clip
  - title: One answer out of an interview
    input: |-
      mode=trim
      video=1280x720
      length=12:00
      megabytes=300
      start=3:10
      end=4:05
    shown: From 3:10 to 4:05 of a 12 minute video
    note: Only the chosen part is played, so this takes under a minute.
  - title: A highlight
    input: |-
      mode=trim
      video=1280x720
      length=5:00
      megabytes=80
      start=2:00.5
      end=2:08
    shown: From 2:00.5 to 2:08
options:
  - name: Start, End
    description: Times in the video. Tenths of a second are allowed.
  - name: Quality
    description: The part is encoded again at about the bit rate of the original, with its sound.
errorReference:
  - code: VIDEO_BAD_RANGE
    description: The start and end times do not describe a part of the video.
  - code: VIDEO_BAD_TARGET
    description: The wanted size is not below the video, or too small for its length.
faq:
  - question: Is the cut exact to the frame?
    answer: Not always. The recording can begin or end a few frames off.
  - question: Can I join two parts?
    answer: Not here. Each run saves one part.
  - question: Will there be a watermark?
    answer: No. Nothing is added to the picture.
relatedGuideIds: [compress-video-for-email, gif-file-size]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## Trimming for an upload limit

Cutting is the cheapest way to get under a limit, because a video half as long is about half as large. If it is still too big, pass it to [Compress Video](/compress-video). For a short silent loop, [Video to GIF](/video-to-gif) may suit a chat better.

## Trimming troubleshooting

**The end time is refused.** It must be later than the start. A value past the end of the video is taken as the end.

**The player shows no length for the new file.** Recordings made by a browser sometimes leave the length out of the file header. They play normally.

**The first moment looks frozen.** The recorder needs an instant to start. Begin half a second earlier than you need.

## Limits and privacy<span id="limits-and-resource-protection"></span>

One video at a time, up to `500 MB`. Making a part takes as long as the part. The video is played and recorded by your own browser and is not sent to our servers.
