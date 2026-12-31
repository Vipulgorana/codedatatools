---
headings:
  definition: "Trimming without an upload"
  steps: "Cut an audio file"
  examples: "Writing times"
  options: "Settings"
showExampleSizes: false
definition: "This tool cuts one part out of a song or recording: the start of a voice note, a clip for a presentation or a ringtone. Your browser reads the file, and the part is saved as an uncompressed WAV."
steps:
  - "Choose or drop an audio file."
  - "Type the start and end, then select Play part to check."
  - "Download the WAV file."
examples:
  - title: "Seconds from the start"
    input: "start=0:05\nend=0:12.5"
    shown: "From 0:05 to 0:12.5"
    note: "Seven and a half seconds."
  - title: "A later part"
    input: "start=1:00\nend=1:30"
    shown: "From 1:00 to 1:30"
    note: "Half a minute, a common ringtone length."
options:
  - name: "Start and End"
    description: "Minutes and seconds, such as 1:05.5."
  - name: "Fade in and out"
    description: "One second at each side, so the cut does not click."
errorReference:
  - code: AUDIOCUT_BAD_RANGE
    description: "The times do not make a part."
faq:
  - question: "Why WAV and not MP3?"
    answer: "Browsers can read MP3 but cannot write it. WAV keeps the sound as decoded, in a larger file."
  - question: "Can I join two files?"
    answer: "Not here. This tool cuts one part."
  - question: "Is my recording uploaded?"
    answer: "No. It stays in your browser."
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## How large the WAV file is

The part is written at 44.1 kHz with 16 bits per sample.

| Length | Mono | Stereo |
| --- | --- | --- |
| 30 seconds | 2.6 MB | 5.3 MB |
| 1 minute | 5.3 MB | 10.6 MB |
| 5 minutes | 26.5 MB | 52.9 MB |

A WAV file is larger than the MP3 it came from. If a site or phone needs another format, convert the WAV in an audio program.

## Audio troubleshooting

**The file cannot be read.** Which formats work depends on the browser. MP3 and WAV work everywhere.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The audio is read on your device and is not sent anywhere. Files up to `60 MB`.
