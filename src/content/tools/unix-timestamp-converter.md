---
definition: Convert Unix epoch timestamps (in seconds or milliseconds) to ISO 8601 UTC, RFC 2822 UTC, DST-aware IANA timezone formats, and human-readable relative time—or parse ISO 8601 and date strings back into epoch timestamps locally in your browser. In Auto mode, numeric inputs with magnitude >= 1e11 (100,000,000,000) are interpreted as milliseconds while smaller numbers are treated as seconds.
steps:
  - Enter a Unix timestamp, paste an ISO 8601 date string, or click Now / Epoch 0 / Y2038.
  - Keep Input interpretation on Auto (or override explicitly to Seconds, Milliseconds, or Date string) and choose a Target timezone.
  - View live ISO UTC, zoned local/IANA time, epoch seconds/ms, and relative delta immediately.
  - Copy any individual field, Copy all rows, or Download JSON.
examples:
  - title: Auto-detected Unix seconds to UTC, zoned time, and milliseconds
    input: 'value=1700000000 unit=auto timeZone=UTC'
    note: Numbers with |value| < 1e11 are treated as Unix seconds (1700000000 -> 2023-11-14T22:13:20.000Z).
  - title: Auto-detected milliseconds formatted in a DST-observing zone
    input: 'value=1772955000000 unit=auto timeZone=America/New_York'
    note: Numbers with |value| >= 1e11 are detected automatically as milliseconds and rendered with the active DST offset.
options:
  - name: Input interpretation (Auto / Seconds / Milliseconds / Date)
    description: Auto distinguishes seconds vs milliseconds at the ±1e11 threshold (dates from ±1973 in ms vs ±year 5138 in seconds) and falls back to ISO/date parsing for non-numeric text.
  - name: Target timezone
    description: Formats the target local date/time via Intl.DateTimeFormat across UTC, browser local time, or major IANA zones with live DST offset calculation.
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
  - question: How does Auto mode tell Unix seconds apart from milliseconds?
    answer: 'Any numeric input whose absolute value is at least 100,000,000,000 (1e11) is interpreted as milliseconds; smaller magnitudes are treated as seconds. You can override this threshold anytime with the explicit Seconds or Milliseconds selector.'
  - question: Are leap seconds represented in Unix timestamps?
    answer: 'No. Following POSIX Unix epoch semantics and ECMAScript Date, every day is treated as exactly 86,400 seconds and UTC leap seconds are not explicitly represented.'
  - question: Does this handle negative pre-1970 dates and values after January 19, 2038?
    answer: 'Yes. Both pre-1970 negative timestamps and post-2038 64-bit timestamps work cleanly up to JavaScript Date bounds (±8.64e15 ms), with an informational badge calling out the signed 32-bit time_t overflow threshold.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Debugging JWT `exp`/`iat` claims, database epoch columns, and API webhook timestamps across UTC and DST-sensitive timezones offline.
- Checking the `>= 1e11` seconds-vs-milliseconds heuristic and year-2038 32-bit boundaries.

## Common errors and troubleshooting

- **The year is far in the future:** The value is probably in microseconds or nanoseconds. Divide by 1,000 or 1,000,000 to get milliseconds.
- **A date is off by some hours:** An ISO date without a time is read as UTC, but a date with a time and no offset is read in your browser's time zone. Add `Z` or an offset such as `+05:30`.
- **A year was read as a timestamp:** In Auto mode `2023` means 2,023 seconds. Choose **Date / ISO 8601 string**.

## Limits and resource protection

- Runs synchronously in browser memory using native `Date` and `Intl.DateTimeFormat` (`±8.64e15 ms` ECMAScript bound, zero network or storage calls).
