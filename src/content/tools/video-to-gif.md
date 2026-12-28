---
headings:
  definition: "A short clip as a GIF"
  steps: "Convert a video to GIF"
  examples: "Sizes and frame rates"
  options: "Settings"
showExampleSizes: false
definition: "A GIF plays by itself in chats, documents and issue trackers that do not show video. This tool takes a short part of your video and writes it as a GIF.\n\nGIF files have no sound and grow quickly, so a few seconds at a modest width works best."
steps:
  - "Choose or drop a video."
  - "Set the start and end in seconds, the frame rate and the width."
  - "Select Make GIF, then download it."
examples:
  - title: "Three seconds for a chat"
    input: "start=0\nend=3\nfps=10"
    shown: "0 to 3 seconds at 10 frames per second"
    note: "Thirty frames, 480 pixels wide."
  - title: "A smooth short loop"
    input: "start=2\nend=4\nfps=20"
    shown: "2 to 4 seconds at 20 frames per second"
    note: "Smoother, and about twice the size for each second."
options:
  - name: "Start and End"
    description: "In seconds. Only this part is used."
  - name: "Frames per second"
    description: "More is smoother and larger. 10 suits most clips."
  - name: "Width"
    description: "The height follows the video. It is never enlarged."
errorReference:
  - code: VIDEOGIF_BAD_RANGE
    description: "The end is not after the start."
  - code: VIDEOGIF_TOO_LARGE
    description: "The part has too many pixels over all frames."
faq:
  - question: "Why is the GIF bigger than the video?"
    answer: "Video formats store changes between frames far better than GIF does. Make it shorter or narrower, or use GIF Compressor."
  - question: "Is there sound?"
    answer: "No. GIF cannot hold sound."
  - question: "Is my video uploaded?"
    answer: "No. Your browser plays it and takes the frames."
relatedGuideIds: [gif-file-size]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Video troubleshooting

**The video does not load.** Your browser cannot play that format. MP4 with H.264 works almost everywhere.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The video is read on your device and is not sent anywhere. Files up to `500 MB`, and 40 million pixels over all frames.
