---
headings:
  definition: The sound without the picture
  steps: How to get the audio from a video
  examples: How large the WAV file gets
  options: What you get
showExampleSizes: false
definition: |-
  A talk, an interview or a voice note that arrived as a video is easier to keep as sound. Choose the file and the page reads only its audio, then offers it as a WAV file.
  
  It is much quicker than playing the video through, because the sound is decoded in one go.
steps:
  - Choose or drop a video.
  - Wait until the sound is read.
  - Listen with the player, then press Download WAV.
examples:
  - title: A short clip
    input: |-
      length=0:45
      channels=2
    shown: 45 seconds of stereo sound
  - title: A recorded meeting
    input: |-
      length=30:00
      channels=1
    shown: 30 minutes of mono sound
    note: WAV is uncompressed, so long recordings give large files.
  - title: A music video
    input: |-
      length=3:30
      channels=2
    shown: 3 minutes 30 seconds of stereo sound
options:
  - name: Format
    description: WAV with 16 bits and 44,100 samples a second, which every audio program opens.
  - name: Channels
    description: Mono stays mono. Anything with more than two channels is cut to the first two.
errorReference:
  - code: EXTRACT_NO_LENGTH
    description: The video holds no sound that the browser can read.
faq:
  - question: Why not MP3?
    answer: Browsers cannot write MP3 on their own. WAV keeps all the quality and converts well in any audio program.
  - question: Can I save only a part of the sound?
    answer: Extract it here first, then cut the part with the Audio Cutter.
  - question: Is the sound changed?
    answer: It is decoded and written without compression, at a sample rate of 44,100.
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## Which videos work

MP4 and MOV files from phones work in current Chrome, Edge and Safari. WebM recordings work in Chrome, Edge and Firefox. An MKV file depends on the sound format inside it.

To cut the result, continue with the [Audio Cutter](/audio-cutter). To keep the picture and drop the sound, use [Mute Video](/mute-video).

## Audio extraction troubleshooting

**No sound could be read.** The video may be silent, such as a screen recording made without a microphone. Play it with the volume up to check.

**The page reloads on a phone.** A long video fills the memory. Try a computer, or a shorter file.

**The WAV is larger than the video.** That is expected: video files store sound compressed, and WAV does not.

## Limits and privacy<span id="limits-and-resource-protection"></span>

One video at a time, up to `300 MB`. Very long sound also needs a lot of free memory. The file is read by your browser and is not sent to our servers.
