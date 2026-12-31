---
headings:
  definition: "What it is for"
  steps: "Repeat a text"
  examples: "Two repeats"
  options: "Settings"
showExampleSizes: false
definition: "This tool writes a text many times over. It helps to fill a field to its limit, to build test data or to prepare a list of equal rows."
steps:
  - "Type the text."
  - "Set how many times it should appear."
  - "Choose what goes between the copies, then copy the result."
examples:
  - title: "A test row three times"
    input: "id,name x 3"
    note: "Each copy is on its own line."
  - title: "A short word"
    input: "ha x 5"
    note: "Five lines."
options:
  - name: "Times"
    description: "From 1 to 100,000."
  - name: "Between the copies"
    description: "A new line, a space, a comma or nothing."
errorReference:
  - code: REPEAT_EMPTY_INPUT
    description: "There is no text."
  - code: REPEAT_INVALID_COUNT
    description: "The number of repeats is out of range."
  - code: REPEAT_TOO_LARGE
    description: "The result would be longer than 1,000,000 characters."
faq:
  - question: "Is there a limit?"
    answer: "Yes, 1,000,000 characters in the result, so the page stays usable."
  - question: "Can I repeat several lines?"
    answer: "Yes. The whole block is repeated."
  - question: "Should I use this to send many messages?"
    answer: "Flooding other people with text breaks the rules of most services."
relatedGuideIds: [character-count]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Repeat troubleshooting

**The result has no line breaks.** Check the setting between the copies.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The text is repeated in your browser and is not sent anywhere.
