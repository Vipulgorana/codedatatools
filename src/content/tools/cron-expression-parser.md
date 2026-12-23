---
headings:
  definition: How do you read a cron expression?
  steps: How to check a cron schedule
  examples: Schedules and their next runs
  options: Builder, syntax and time zone
showExampleSizes: false
definition: |-
  A cron line has five fields: minute, hour, day of the month, month and day of the week. */15 9-17 * * 1-5 means every 15 minutes from 09:00 to 17:45, Monday to Friday.

  Paste an expression to see it in words, or set the schedule in the form and let it write the expression. Either way you get the coming run times, which is the quickest way to catch a schedule that is not what you meant.
steps:
  - Type an expression, pick one from Common schedules, or set Repeat, the hours and the days under Build a schedule.
  - Choose the time zone that the server uses.
  - Set how many runs to list, up to 25.
  - Compare the dates with what you expect, then copy them.
examples:
  - title: Every 15 minutes during business hours Monday through Friday
    input: '{"expression":"*/15 9-17 * * 1-5","timeZone":"UTC","count":4}'
    note: 'The hour range includes 17, so the last run of the day is at 17:45.'
  - title: POSIX union when both day-of-month and day-of-week are restricted
    input: '{"expression":"0 12 15 * 5","timeZone":"America/New_York","count":4}'
    note: 'With both day fields set, the job runs on the 15th and also on each Friday.'
options:
  - name: Build a schedule
    description: Repeats by the minute, by the hour, on chosen weekdays, or once a month or year. The form follows the expression, so you can switch between typing and choosing.
  - name: Supported syntax
    description: Numbers, lists, ranges, steps, month and weekday names, and @hourly, @daily, @midnight, @weekly, @monthly, @yearly and @annually. 0 and 7 both mean Sunday.
  - name: Time zone and Next runs
    description: UTC, your local zone or a listed city, with 1 to 25 runs.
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
  - question: Does it read Quartz, Spring or AWS expressions?
    answer: 'No. Six or seven fields and the symbols ?, L, W and # are refused, so that you do not get a wrong reading.'
  - question: Why does the job run on more days than I expected?
    answer: 'When day of month and day of week are both restricted, standard cron runs on either. To run on the first Monday only, check the date inside your script.'
  - question: What happens at a daylight saving change?
    answer: 'A time that does not exist in spring is skipped in this list, and a repeated autumn time is listed twice. Real cron programs differ, so avoid the changing hour.'
  - question: Does */7 mean every seven minutes?
    answer: 'Only within each hour. It runs at minutes 0, 7, 14 and so on to 56, then again at 0, four minutes later.'
relatedGuideIds: [read-cron-expressions]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common cron schedules

Copy a line into your crontab, or pick the same entry under **Common schedules** in the form to see its next runs.

| Expression | When it runs |
| --- | --- |
| `* * * * *` | Every minute |
| `*/5 * * * *` | Every 5 minutes |
| `*/15 * * * *` | Every 15 minutes |
| `*/30 * * * *` | Every 30 minutes |
| `0 * * * *` | Every hour, on the hour |
| `0 */6 * * *` | Every 6 hours, from midnight |
| `0 9-17 * * 1-5` | Hourly from 09:00 to 17:00, Monday to Friday |
| `0 0 * * *` | Every day at midnight |
| `30 2 * * *` | Every day at 02:30 |
| `0 8,20 * * *` | Every day at 08:00 and 20:00 |
| `0 9 * * 1-5` | Monday to Friday at 09:00 |
| `0 10 * * 0,6` | Saturday and Sunday at 10:00 |
| `0 9 * * 1` | Every Monday at 09:00 |
| `0 0 1 * *` | First day of the month at midnight |
| `0 12 1,15 * *` | 1st and 15th of the month at 12:00 |
| `0 0 1 1,4,7,10 *` | First day of each quarter at midnight |
| `0 0 1 1 *` | Once a year, on 1 January at midnight |

The builder offers only intervals that fit evenly into an hour or a day. Every 45 minutes or every 5 hours cannot be written as one step, because cron starts counting again at each full hour and at midnight.

## Check before you deploy

- Set the time zone of the server. Many containers and CI services use UTC.
- Look at the runs around the end of a month if the day of month is above 28.
- If day of month is written as `*/2` and a weekday is also set, verify on your system. This tool follows the cron on most Linux servers: a day has to match both fields when one of them starts with `*`. Kubernetes runs on either.

## Cron troubleshooting

**"Found 6 fields".** Remove the seconds or year field used by Quartz and AWS.

**The schedule is called impossible.** A date such as 30 February never comes.

**`@reboot` is rejected.** It has no clock time, so there is nothing to list.

## Limits and data handling<span id="limits-and-resource-protection"></span>

The list holds up to `25` runs and looks up to 8 years ahead. It is calculated in your browser, and the expression is not sent to our servers.
