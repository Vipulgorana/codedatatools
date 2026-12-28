---
headings:
  definition: A silent copy
  steps: How to remove the sound from a video
  examples: What a muted copy looks like
  options: What stays the same
showExampleSizes: false
definition: |-
  Before a screen recording or a clip from the street is shared, the background talk often has to go. This page makes a copy of the video with no sound track at all.
  
  Your original file is not changed.
steps:
  - Choose or drop a video.
  - Press Remove sound and keep the tab open while it works.
  - Play the result, then press Download video.
examples:
  - title: A phone clip
    input: |-
      mode=mute
      video=1920x1080
      length=0:40
      megabytes=90
    shown: Full HD clip, 40 seconds
  - title: A screen recording
    input: |-
      mode=mute
      video=1280x720
      length=3:00
      megabytes=40
    shown: 720p recording, 3 minutes
    note: The time to make it is the length of the video.
  - title: A short loop for a website
    input: |-
      mode=mute
      video=854x480
      length=0:08
      megabytes=3
    shown: 480p loop, 8 seconds
options:
  - name: Picture
    description: Kept at its size. It is encoded again at about the quality of the original.
  - name: Sound
    description: Left out completely, not only turned down.
errorReference:
  - code: VIDEO_BAD_RANGE
    description: The start and end times do not describe a part of the video.
  - code: VIDEO_BAD_TARGET
    description: The wanted size is not below the video, or too small for its length.
faq:
  - question: Can the sound be brought back later?
    answer: Not from the silent copy. Keep your original if you may need it.
  - question: Why does it take as long as the video?
    answer: The browser records the video while playing it, because it has no way to copy the picture alone.
  - question: Can I mute only a few seconds?
    answer: No, the whole copy is silent. Trim the video into parts first if only one needs it.
relatedGuideIds: [compress-video-for-email, gif-file-size]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## Before you share a clip

A silent file is also a little smaller. If the size matters more than the picture, [Compress Video](/compress-video) lets you name a limit, and the sound can be saved on its own with [Extract Audio from Video](/extract-audio-from-video).

## Muting troubleshooting

**The result is WebM, not MP4.** The page records in the format your browser offers. Chrome and Safari of recent versions give MP4, and others give WebM.

**The picture stutters.** The computer was busy while recording. Close other programs and run it again.

**Progress stops.** Recording pauses while the tab is hidden. Return to the tab and it goes on.

## Limits and privacy<span id="limits-and-resource-protection"></span>

One video at a time, up to `500 MB`. A browser that cannot record video says so. The video is played and recorded by your own browser and is not sent to our servers.
