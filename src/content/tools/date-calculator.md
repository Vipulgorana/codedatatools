---
headings:
  definition: "What it calculates"
  steps: "Calculate with dates"
  examples: "Examples of both uses"
  options: "Settings"
showExampleSizes: false
definition: "This tool measures the time between two dates, or finds the date that lies a given time before or after another one.\n\nIt counts calendar days, so clock changes and time zones play no part."
steps:
  - "Choose what to calculate."
  - "Enter the dates, or a date and an amount such as 90 days."
  - "Read the result and copy it."
examples:
  - title: "Days between two dates"
    input: "2026-01-01 to 2026-03-15"
    note: "The first date is not counted unless the row says both."
  - title: "A payment term"
    input: "2026-01-31 + 30 days"
    note: "Days are counted on from the start date."
  - title: "One month later"
    input: "2026-01-31 + 1 month"
    note: "February is shorter, so the result is its last day."
options:
  - name: "Calculate"
    description: "The time between two dates, or a new date."
  - name: "Amount"
    description: "A number followed by days, weeks, months or years. Several parts can be combined."
errorReference:
  - code: DATE_EMPTY_INPUT
    description: "There is no date."
  - code: DATE_INVALID_DATE
    description: "A date does not exist or is not written as year-month-day."
  - code: DATE_INVALID_AMOUNT
    description: "The amount is not a number with a unit."
  - code: DATE_OUT_OF_RANGE
    description: "The result is before year 1 or after year 9999."
faq:
  - question: "Are public holidays left out of the weekdays?"
    answer: "No. Holidays differ by country, so only Saturdays and Sundays are left out."
  - question: "Which date is added first, months or days?"
    answer: "Months and years are added first, then weeks and days."
  - question: "Can the second date be the earlier one?"
    answer: "Yes. The tool puts them in order before it counts."
relatedGuideIds: [date-off-by-one-day]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Worked examples

| Question | Result |
| --- | --- |
| 90 days after 15 January 2026 | Wednesday 15 April 2026 |
| One month after 31 January 2026 | 28 February 2026 |
| One month before 31 March 2026 | 28 February 2026 |
| Days from 1 January to 31 December 2026 | 364, or 365 counting both |
| Monday to Friday days in that span | 260 |

A month is not a fixed number of days. If a contract says 30 days, add days; if it says one month, add a month.

## Date troubleshooting

**Counting both ends.** From Monday to Friday of one week is 4 days between, and 5 days when both are counted. Check which one a contract or a booking means.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The dates are read in your browser and are not sent anywhere.
