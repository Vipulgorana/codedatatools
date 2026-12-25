---
headings:
  definition: 'Where Morse is still used'
  steps: 'Translate Morse code'
  examples: 'Both directions'
  options: 'Direction'
showExampleSizes: false
definition: |-
  Morse code writes each letter as short and long signals. Radio amateurs, navigation beacons and puzzle makers still use it.

  Type ordinary text to get dots and dashes, or paste dots and dashes to read them. The translator notices which one you gave it.
steps:
  - 'Type or paste your text.'
  - 'Read the translation on the right.'
  - 'Select Listen to hear it, and choose a speed.'
examples:
  - title: 'Words into dots and dashes'
    input: 'Meet at pier 4'
    note: 'A space separates letters and a slash separates words.'
  - title: 'A distress call read back'
    input: '... --- ...'
    note: 'Three short, three long, three short.'
options:
  - name: 'Direction'
    description: 'Notice by itself, text to Morse, or Morse to text. Set it if your text consists only of dots and hyphens.'
errorReference:
  - code: MORSE_EMPTY_INPUT
    description: 'There is nothing to translate.'
  - code: MORSE_UNKNOWN_CHARACTER
    description: 'Warning. Morse has no sign for a character, so it is left out.'
  - code: MORSE_UNKNOWN_CODE
    description: 'Warning. A group of dots and dashes is no letter and shows as a square.'
  - code: INPUT_TOO_LARGE
    description: 'The text has more than 100,000 characters.'
faq:
  - question: 'How fast is the normal speed?'
    answer: '15 words a minute. One dot then lasts 80 milliseconds, and a dash is three times as long.'
  - question: 'Are capitals and small letters different?'
    answer: 'No. Morse code has one sign for each letter.'
  - question: 'Can I save the sound?'
    answer: 'No. The tone is made while it plays. The text of the code can be downloaded.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Timing

The gap inside a letter is one dot long, between letters three, and between words seven. Learners usually keep the letters fast and make the gaps longer.

## Morse troubleshooting

**Squares in the result.** Letters need a space between them. Without it, several letters run into one long group.

**No sound.** Check the volume of the device and whether the tab is muted. On an iPhone the silent switch can also mute it.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `1 MiB` |
| Updates as you type | Up to `256 KiB` |
| Output preview | Up to `256 KiB` |

The text is translated in your browser and not sent to our servers.
