---
headings:
  definition: "Why a date matters"
  steps: "Convert a time"
  examples: "A summer and a winter meeting"
  options: "Settings"
showExampleSizes: false
definition: "The difference between two cities is not fixed, because countries change their clocks on different days. This tool uses the rules for the date you pick.\n\nThe zone data comes from your browser, which follows the IANA time zone database."
steps:
  - "Enter the date and time."
  - "Choose the zone the time belongs to."
  - "Choose up to three zones to compare."
examples:
  - title: "A meeting in July"
    input: "2026-07-01 12:00 Europe/London to Asia/Kolkata, America/New_York"
    note: "London is on summer time."
  - title: "The same hour in January"
    input: "2026-01-01 12:00 Europe/London to Asia/Kolkata, America/New_York"
    note: "The gap to Kolkata is an hour larger."
options:
  - name: "From"
    description: "The zone the date and time are written in."
  - name: "To"
    description: "The zones to show. UTC is always listed."
errorReference:
  - code: ZONE_EMPTY_INPUT
    description: "There is no time."
  - code: ZONE_INVALID_TIME
    description: "The date or the time is not valid."
  - code: ZONE_UNKNOWN_ZONE
    description: "The browser does not know a zone name."
faq:
  - question: "What happens to a time that the clocks skip?"
    answer: "The tool moves it forward and says so above the result."
  - question: "Why are zones named after cities?"
    answer: "A city name stands for one set of clock rules, which is more exact than letters such as CST."
  - question: "Which zone should I pick for IST or EST?"
    answer: "Pick a city, such as Asia/Kolkata for India Standard Time or America/New_York for US Eastern time."
relatedGuideIds: [date-off-by-one-day]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Time zone troubleshooting

**Times that happen twice.** When clocks go back, one hour is shown twice. The tool takes the first one and tells you.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The conversion runs in your browser.
