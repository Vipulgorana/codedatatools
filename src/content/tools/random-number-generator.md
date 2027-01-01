---
headings:
  definition: "How the numbers are chosen"
  steps: "Draw random numbers"
  examples: "Ranges"
  options: "Settings"
showExampleSizes: false
definition: "This tool picks whole numbers between two ends that you set, and every number in the range is equally likely. It uses the secure random source of your browser.\n\nUse it to draw a winner, roll a die with any number of sides, or choose a sample from a numbered list."
steps:
  - "Set the smallest and the largest number."
  - "Say how many numbers you want, and whether they may repeat."
  - "Select Pick again for a new draw."
examples:
  - title: "One die"
    input: "1 to 6"
    note: "Each face has the same chance."
  - title: "Six different numbers"
    input: "1 to 49 count 6 unique"
    note: "No number appears twice."
options:
  - name: "From and to"
    description: "Both ends can be drawn. They may be negative."
  - name: "How many"
    description: "From 1 to 1,000 numbers."
  - name: "No repeats"
    description: "Each number is drawn once at most, so the count cannot exceed the size of the range."
errorReference:
  - code: RANDOM_EMPTY_INPUT
    description: "There is no range."
  - code: RANDOM_INVALID_RANGE
    description: "An end is not a whole number, is beyond 2,000,000,000, or the ends are the wrong way round."
  - code: RANDOM_INVALID_COUNT
    description: "The count is outside 1 to 1,000, or too large for numbers without repeats."
faq:
  - question: "Can the same number come twice?"
    answer: "Yes, unless you choose no repeats. A real die repeats too."
  - question: "Is a draw saved anywhere?"
    answer: "No. Reload the page and it is gone, so copy what you need to keep."
  - question: "Is this random enough for a prize draw?"
    answer: "It uses the secure generator of your browser. A draw with legal rules may still need a witness or a record."
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Draw troubleshooting

**Fair draws.** Taking a random value modulo the size of a range favors small numbers. This tool throws away the values that would cause that and draws again.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The numbers are made in your browser and are not sent anywhere.
