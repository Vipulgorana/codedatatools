---
headings:
  definition: "How age is counted"
  steps: "Work out an age"
  examples: "Two dates"
  options: "Settings"
showExampleSizes: false
definition: "An age in years, months and days counts whole years from the date of birth, then whole months, then the days left over.\n\nBy default it is the age today. Set another date to find the age on that day, such as the closing date of a form."
steps:
  - "Enter the date of birth."
  - "Change the second date if you need the age on another day."
  - "Copy the row you need."
examples:
  - title: "Age on New Year’s Day 2026"
    input: "1990-05-14 to 2026-01-01"
    note: "The first date is the birth, the second is the day you ask about."
  - title: "A birthday on 29 February"
    input: "2004-02-29 to 2025-02-28"
    note: "In a year without that day, the birthday is counted on 28 February."
options:
  - name: "Date of birth"
    description: "Year, month and day."
  - name: "Age on"
    description: "Today unless you change it."
errorReference:
  - code: AGE_EMPTY_INPUT
    description: "There is no date of birth."
  - code: AGE_INVALID_DATE
    description: "A date does not exist or is not written as year-month-day."
  - code: AGE_BEFORE_BIRTH
    description: "The second date is earlier than the birth."
faq:
  - question: "Does the hour of birth matter?"
    answer: "No. The tool counts calendar days only."
  - question: "Is the date of birth stored?"
    answer: "No. It stays on the page until you close it."
  - question: "How old will I be on a future date?"
    answer: "Set that date in Age on. It may be any day after the date of birth."
relatedGuideIds: [date-off-by-one-day]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## A worked example

Someone born on 14 May 1990 is, on 1 January 2026:

| Row | Result |
| --- | --- |
| Age | 35 years, 7 months, 18 days |
| In months | 427 months |
| In days | 13,016 days |
| Born on a | Monday |
| Next birthday | Thursday 14 May 2026, turning 36 |

## Age on a form's closing date

Application forms often ask for your age on a fixed day, not today. Enter that day in **Age on**, then compare the years with the lower and upper limit in the notice. Read how the notice words the limit, because being born on the boundary date can count either way.

## Age troubleshooting

**Months of different length.** A month after 31 January ends on the last day of February. The days that remain are counted from there.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The dates are read in your browser and are not sent anywhere.
