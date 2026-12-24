---
headings:
  definition: What is Unix epoch time?
  steps: How to convert epoch time to a date
  examples: Epoch conversion examples
  options: Reading the input
showExampleSizes: false
definition: |-
  Epoch time, also called a Unix timestamp, is the number of seconds since 00:00 UTC on 1 January 1970, the Unix epoch. Logs, databases and tokens store time this way because one number means the same moment everywhere.

  JavaScript and many APIs count milliseconds instead. The converter works out which one you have, and you can override it.
steps:
  - Enter a number or a date, or select Now. For several, put each on its own line.
  - Leave Input interpretation on Auto unless the guess is wrong.
  - Choose a time zone. To get the first or last moment of that day, change Time of day.
  - Copy the field you need, or all of them. With several lines you get a table, and each column has its own Copy button.
examples:
  - title: Epoch seconds to a date
    input: 'value=1700000000 unit=auto timeZone=UTC'
    shown: '1700000000, shown in UTC'
    note: 'A ten-digit value is read as seconds.'
  - title: Epoch milliseconds to a date in New York
    input: 'value=1772955000000 unit=auto timeZone=America/New_York'
    shown: '1772955000000, shown in New York time'
    note: 'A thirteen-digit value is read as milliseconds, and New York time is shown with its offset on that date.'
  - title: Start of a day in New York
    input: 'value=2026-03-08 day=start timeZone=America/New_York'
    shown: '2026-03-08, start of the day in New York'
    note: 'The day begins at midnight in New York, which is 05:00 UTC on this date.'
  - title: Auto-detected microseconds
    input: 'value=1700000000123456 unit=auto timeZone=UTC'
    shown: '1700000000123456, shown in UTC'
    note: 'A sixteen-digit value is read as microseconds. All six decimals are kept in the ISO 8601 line.'
options:
  - name: Input interpretation
    description: Auto, Seconds, Milliseconds, Microseconds or Date. Auto treats numbers of at least 100,000,000,000 as milliseconds and numbers of at least 100,000,000,000,000 as microseconds. It decides for each line separately.
  - name: Target timezone
    description: UTC, your local zone or any other zone that your browser knows. Type a city or region to find it.
  - name: Time of day
    description: As entered, Start of day or End of day. The day is the one in the target timezone.
errorReference:
  - code: TIMESTAMP_EMPTY_INPUT
    description: 'Enter a Unix timestamp or date string to convert.'
  - code: TIMESTAMP_INVALID_FORMAT
    description: 'Input could not be parsed under the selected unit or standard date parser.'
  - code: TIMESTAMP_OUT_OF_RANGE
    description: 'Value exceeds JavaScript Date range (±8,640,000,000,000,000 milliseconds around 1970).'
  - code: TIMESTAMP_INVALID_TIMEZONE
    description: 'Selected timezone is not a recognized IANA identifier.'
  - code: TIMESTAMP_TOO_MANY_LINES
    description: 'More than 1,000 lines were entered. Convert them in parts.'
  - code: INPUT_TOO_LARGE
    description: 'A timestamp or date is longer than 256 characters.'
faq:
  - question: Does a timestamp have a time zone?
    answer: 'No. It marks a moment. A zone is applied only when the moment is written as a date and time.'
  - question: What is the year 2038 problem?
    answer: 'A signed 32-bit counter of seconds runs out on 19 January 2038. The converter handles later dates and tells you when a value passes that line.'
  - question: Are leap seconds counted?
    answer: 'No. Unix time treats each day as 86,400 seconds.'
  - question: How do I convert a list of timestamps?
    answer: 'Paste up to 1,000 of them, one per line. Dates and numbers can be mixed. A line that cannot be read is marked in the table, and the others are still converted.'
  - question: What is the end of a day?
    answer: 'Its last microsecond, 23:59:59.999999 on most days. For a database query it is safer to ask for times before the start of the next day.'
  - question: Can it convert dates before 1970?
    answer: 'Yes. They are negative numbers.'
relatedGuideIds:
  - unix-timestamps
  - uuid-v4-vs-v7
  - read-cron-expressions
  - date-off-by-one-day
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Typing dates without surprises

Write dates as ISO 8601 with a zone, such as `2026-03-08T09:30:00+05:30` or with `Z` for UTC. A date without a time is read as UTC. A date and time without a zone is read in the zone of your browser.

To see the times inside a token, use the [JWT Decoder](/jwt-decoder). For schedules, use the [Cron Expression Parser](/cron-expression-parser).

## Start and end of day

A day starts at a different moment in each zone, so set **Target timezone** first. A date without a time, such as `2026-03-08`, means that day in the target zone. Anything else is a moment, and the converter uses the day it falls on there.

When the clocks change, a day has 23 or 25 hours. In New York, 8 March 2026 runs from `1772946000` to `1773028799`, which is 23 hours. Adding 86,400 seconds to the start would land an hour into the next day.

## Timestamp troubleshooting

**The year is absurdly large.** The number is probably in nanoseconds, which have 19 digits today. Remove the last 3 digits to get microseconds.

**The date is 1970.** A small number was read as seconds. `2023` means 2,023 seconds, so choose **Date** if you meant the year.

**Off by a few hours.** The input had no zone. Add `Z` or an offset.

## Limits and data handling<span id="limits-and-resource-protection"></span>

You can convert 1,000 lines at a time. Values can be up to `8.64e15` milliseconds either side of 1970, which is the range of JavaScript dates. Conversion happens in your browser with its own time zone data, and nothing is sent to our servers.
