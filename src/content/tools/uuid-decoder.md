---
headings:
  definition: "What an ID says about itself"
  steps: "Decode a UUID or ULID"
  examples: "Which IDs hold a time"
  options: "Settings"
showExampleSizes: false
definition: "Some identifiers carry the moment they were made. UUID versions 1, 6 and 7 and every ULID start from a clock. This tool reads that time, so you can tell when a row or a log entry came to be.\n\nVersion 4 is random and holds no time."
steps:
  - "Paste the ID."
  - "Read the version and the time."
  - "Copy the value you need."
examples:
  - title: "A UUID version 7"
    input: "017f22e2-79b0-7cc3-98c4-dc0c0c07398f"
    note: "Made on 22 February 2022 at 19:22:22 UTC."
  - title: "A ULID"
    input: "01ARZ3NDEKTSV4RRFFQ69G5FAV"
    note: "The example from the ULID specification, from July 2016."
errorReference:
  - code: ID_UNKNOWN
    description: "The text is neither a UUID nor a ULID."
faq:
  - question: "Can the time be trusted?"
    answer: "It is what the machine that made the ID wrote. A wrong clock or a made-up ID gives a wrong time."
  - question: "How do I tell a ULID from a UUID?"
    answer: "A ULID has 26 letters and digits and no hyphens. A UUID has 32 hexadecimal digits."
  - question: "Is the ID sent anywhere?"
    answer: "No. It is read in your browser."
relatedGuideIds: [uuid-v4-vs-v7]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Decoding troubleshooting

**No time is shown.** The ID is a version that holds none, most often version 4.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The ID is read in your browser and is not sent anywhere.
