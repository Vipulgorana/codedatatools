---
headings:
  definition: "A cipher that shifts letters"
  steps: "Encrypt or decrypt"
  examples: "Two shifts"
  options: "Settings"
showExampleSizes: false
definition: "A Caesar cipher replaces each letter with the one a fixed number of places further along the alphabet. With a shift of 13, called ROT13, doing it twice gives the text back.\n\nIt hides a text from a casual glance only. Anyone can break it, so never use it for secrets."
steps:
  - "Type the text."
  - "Set the shift and the direction."
  - "Copy the result. For an unknown shift, read the list of all shifts."
examples:
  - title: "ROT13"
    input: "Hello, World!"
    note: "The default shift is 13."
  - title: "The same again"
    input: "Uryyb, Jbeyq!"
    note: "ROT13 undoes itself."
options:
  - name: "Shift"
    description: "From 0 to 25."
  - name: "Direction"
    description: "Encrypt moves forward, decrypt moves back."
errorReference:
  - code: CAESAR_EMPTY_INPUT
    description: "There is no text."
  - code: CAESAR_INVALID_SHIFT
    description: "The shift is not a whole number from 0 to 25."
  - code: CAESAR_TOO_LONG
    description: "The text is longer than 10,000 characters."
faq:
  - question: "What happens to digits and signs?"
    answer: "They stay as they are."
  - question: "Are accented letters shifted?"
    answer: "No. Only A to Z move."
  - question: "Is this encryption?"
    answer: "Not in any useful sense. There are only 25 possible shifts."
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Cipher troubleshooting

**The decrypted text is still unreadable.** Look through the list of all shifts. The list reads the first 200 characters.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The text is converted in your browser and is not sent anywhere.
