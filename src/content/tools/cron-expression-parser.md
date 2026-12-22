---
definition: Explain 5-field POSIX cron expressions in plain English, inspect expanded numeric field ranges, and calculate DST-aware upcoming run times in UTC, browser local time, or major IANA timezones. Supports standard commas (,), ranges (-), steps (/), month/weekday names (JAN–DEC, SUN–SAT), Vixie shortcuts (@hourly, @daily, @weekly, @monthly, @yearly), and explicitly rejects unsupported Quartz or 6/7-field syntax rather than guessing.
steps:
  - Enter a 5-field POSIX cron expression (minute hour day-of-month month day-of-week) or click a preset.
  - Pick your target Timezone and how many Next runs (1–25) to compute.
  - Inspect the human summary, 5-field breakdown, and DST-aware run list immediately.
  - Copy any row, Copy all, or Download JSON.
examples:
  - title: Every 15 minutes during business hours Monday through Friday
    input: '{"expression":"*/15 9-17 * * 1-5","timeZone":"UTC","count":4}'
    note: Expands step and range expressions cleanly and skips weekend days.
  - title: POSIX union when both day-of-month and day-of-week are restricted
    input: '{"expression":"0 12 15 * 5","timeZone":"America/New_York","count":4}'
    note: Follows the POSIX day-matching rule by matching on the 15th of the month OR on any Friday, adjusting cleanly for Daylight Saving Time.
options:
  - name: Dialect (5-field POSIX + shortcuts)
    description: 'Supports minute (0–59), hour (0–23), day-of-month (1–31), month (1–12 / JAN–DEC), and day-of-week (0–7 / SUN–SAT, where 0 and 7 both mean Sunday), plus @yearly, @annually, @monthly, @weekly, @daily, @midnight, and @hourly. Quartz tokens (?, L, W, #) and 6/7-field expressions return an explicit unsupported-dialect error.'
  - name: Timezone & Next runs (1–25)
    description: Evaluates upcoming wall-clock matches in the chosen IANA timezone using Intl.DateTimeFormat, skipping non-existent spring-forward hours and preserving repeated fall-back hours.
errorReference:
  - code: CRON_EMPTY_INPUT
    description: 'Enter a 5-field POSIX cron expression or @shortcut.'
  - code: CRON_UNSUPPORTED_DIALECT
    description: '6/7-field schedules or Quartz tokens (?, L, W, #) are not supported; enter 5 POSIX fields.'
  - code: CRON_INVALID_FIELD_COUNT
    description: 'Expected exactly 5 whitespace-separated fields.'
  - code: CRON_INVALID_FIELD
    description: 'Field contains out-of-range numbers, descending ranges, or invalid steps.'
  - code: CRON_IMPOSSIBLE_SCHEDULE
    description: 'Day-of-month never occurs in the selected months (for example February 31).'
  - code: CRON_INVALID_TIMEZONE
    description: 'Selected timezone is not a valid IANA identifier.'
  - code: INPUT_TOO_LARGE
    description: 'Expression is longer than 256 characters.'
faq:
  - question: What happens when both day-of-month and day-of-week are restricted?
    answer: 'POSIX cron applies OR semantics (union) when both day-of-month and day-of-week are non-wildcard fields. For example, "0 12 15 * 5" triggers at noon on the 15th of every month AND every Friday, not only Fridays that fall on the 15th.'
  - question: 'Are Quartz extensions (?, L, W, #) or 6-field seconds schedules supported?'
    answer: 'No. Cron Expression Parser accepts five fields only. It adds the step, name and @shortcut extensions found in common cron implementations to the POSIX syntax, and it surfaces a clear error message if ?, L, W, #, or seconds/year fields appear.'
  - question: How does it handle Daylight Saving Time spring-forward and fall-back?
    answer: 'Because upcoming runs are evaluated directly against target IANA wall-clock parts via Intl.DateTimeFormat, nonexistent local times during spring-forward transitions are skipped while repeated fall-back times appear at each distinct UTC instant.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Auditing CI schedules, Kubernetes CronJobs, and Linux crontab entries offline before deployment.
- Checking DST spring-forward/fall-back behavior and POSIX union semantics on real calendar dates.

## Common errors and troubleshooting

- **Too few or too many fields (`CRON_INVALID_FIELD_COUNT`, `CRON_UNSUPPORTED_DIALECT`):** Remove the seconds or year field from Quartz and AWS schedules, leaving minute, hour, day-of-month, month and day-of-week.
- **Impossible date (`CRON_IMPOSSIBLE_SCHEDULE`):** A day such as 30 February never occurs, so check the day-of-month against the month.
- **Run times differ from your server:** Select the time zone the server uses. Also check schedules that combine a step such as `*/2` in day-of-month with a weekday: this tool matches either field, while some cron implementations require both.

## Limits and resource protection

- Runs synchronously in browser memory (`<= 25` runs within an 8-year lookahead window; zero network calls or storage).
