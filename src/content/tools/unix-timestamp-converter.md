---
headings:
  definition: What is a Unix timestamp?
  steps: How to convert a timestamp
  examples: Seconds and milliseconds
  options: Reading the input
showExampleSizes: false
definition: |-
  It is the number of seconds since 00:00 UTC on 1 January 1970. Logs, databases and tokens store time this way because one number means the same moment everywhere.

  JavaScript and many APIs count milliseconds instead, so the converter works out which one you have, and you can override it.
steps:
  - Enter a number or a date, or select Now.
  - Leave Input interpretation on Auto unless the guess is wrong.
  - Choose a time zone.
  - Copy the field you need, or all of them.
examples:
  - title: Auto-detected Unix seconds to UTC, zoned time, and milliseconds
    input: 'value=1700000000 unit=auto timeZone=UTC'
    note: 'A ten-digit value is read as seconds.'
  - title: Auto-detected milliseconds formatted in a DST-observing zone
    input: 'value=1772955000000 unit=auto timeZone=America/New_York'
    note: 'A thirteen-digit value is read as milliseconds, and New York time is shown with its offset on that date.'
options:
  - name: Input interpretation
    description: Auto, Seconds, Milliseconds or Date. Auto treats numbers of at least 100,000,000,000 as milliseconds.
  - name: Target timezone
    description: UTC, your local zone or a listed city.
errorReference:
  - code: TIMESTAMP_EMPTY_INPUT
    description: 'Enter a Unix timestamp or date string to convert.'
  - code: TIMESTAMP_INVALID_FORMAT
    description: 'Input could not be parsed under the selected unit or standard date parser.'
  - code: TIMESTAMP_OUT_OF_RANGE
    description: 'Value exceeds JavaScript Date range (±8,640,000,000,000,000 milliseconds around 1970).'
  - code: TIMESTAMP_INVALID_TIMEZONE
    description: 'Selected timezone is not a recognized IANA identifier.'
  - code: INPUT_TOO_LARGE
    description: 'Timestamp or date text is longer than 256 characters.'
faq:
  - question: Does a timestamp have a time zone?
    answer: 'No. It marks a moment. A zone is applied only when the moment is written as a date and time.'
  - question: What is the year 2038 problem?
    answer: 'A signed 32-bit counter of seconds runs out on 19 January 2038. The converter handles later dates and tells you when a value passes that line.'
  - question: Are leap seconds counted?
    answer: 'No. Unix time treats each day as 86,400 seconds.'
  - question: Can it convert dates before 1970?
    answer: 'Yes. They are negative numbers.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Typing dates without surprises

Write dates as ISO 8601 with a zone, such as `2026-03-08T09:30:00+05:30` or with `Z` for UTC. A date without a time is read as UTC. A date and time without a zone is read in the zone of your browser.

To see the times inside a token, use the [JWT Decoder](/jwt-decoder). For schedules, use the [Cron Expression Parser](/cron-expression-parser).

## Timestamp troubleshooting

**The year is absurdly large.** The number is probably in microseconds or nanoseconds. Remove 3 or 6 digits.

**The date is 1970.** A small number was read as seconds. `2023` means 2,023 seconds, so choose **Date** if you meant the year.

**Off by a few hours.** The input had no zone. Add `Z` or an offset.

## Limits and data handling<span id="limits-and-resource-protection"></span>

Values can be up to `8.64e15` milliseconds either side of 1970, which is the range of JavaScript dates. Conversion happens in your browser with its own time zone data, and nothing is sent to our servers.
