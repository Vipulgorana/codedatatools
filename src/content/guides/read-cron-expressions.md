---
title: How to read a cron expression
description: Learn what the five cron fields mean, how lists, ranges and steps work, and why a job can run on days or at hours you did not expect.
topic: time
datePublished: 2026-12-23
dateModified: 2026-12-26
status: published
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
relatedToolIds: [cron-expression-parser, unix-timestamp-converter]
---

A cron expression has five fields separated by spaces. From left to right they are minute, hour, day of the month, month and day of the week. A job runs in every minute that fits the fields.

Take `30 6 * * 1`. The minute is 30, the hour is 6, and the day of the week is 1, which is Monday. The two stars mean "any". So the job runs every Monday at 06:30.

Have a cron line already? Paste it into the [Cron Expression Parser](/cron-expression-parser) to read it in words and see when it runs next.

## The five fields

| Position | Field | Values |
| --- | --- | --- |
| 1 | Minute | 0 to 59 |
| 2 | Hour | 0 to 23 |
| 3 | Day of the month | 1 to 31 |
| 4 | Month | 1 to 12 |
| 5 | Day of the week | 0 to 6, where 0 is Sunday |

Most cron programs also accept 7 for Sunday and names such as `MON` or `JAN`. Those are extensions. The POSIX standard only has numbers.

If you mix up the order, remember that the smallest unit comes first. The day of the week is the exception and sits at the end.

## Stars, lists, ranges and steps

| You write | In the hour field it means |
| --- | --- |
| `*` | Every hour |
| `8` | 08:00 to 08:59 |
| `8,20` | The hours 8 and 20 |
| `9-17` | Every hour from 9 to 17, with 17 included |
| `*/6` | The hours 0, 6, 12 and 18 |
| `8-18/2` | The hours 8, 10, 12, 14, 16 and 18 |

The hour field alone does not start a job once an hour. `* 8 * * *` runs 60 times, in every minute from 08:00 to 08:59. For one run at 08:00 you need `0 8 * * *`. This is probably the easiest mistake to make in a crontab.

A range includes its last value, so `*/15 9-17 * * *` does not stop at 17:00. Its last run of the day is at 17:45.

## A step is not an interval

`*/7` in the minute field looks like "every seven minutes". What it means is "minutes 0, 7, 14 and so on, up to 56". At the next full hour the count starts again, so the gap between 56 and 0 is only four minutes.

Steps give an even gap when they divide the field evenly: 5, 10, 15, 20 or 30 for minutes, and 2, 3, 4, 6, 8 or 12 for hours. For something like every 45 minutes, run the job more often and let the script decide whether it is time.

## Two day fields can mean "or"

`0 9 13 * 5` looks like 09:00 on Friday the 13th. It runs on the 13th of every month and also on every Friday. When both day fields are limited, standard cron runs the job if either one matches.

To get only Friday the 13th, let cron pick the date and check the weekday in the command:

```text
0 9 13 * * [ "$(date +\%u)" = 5 ] && /opt/jobs/report.sh
```

The backslash is needed because an unescaped `%` in a crontab command is turned into a line break.

Steps make this harder. In `0 0 */2 * 1` the day of the month begins with a star. The cron on many Linux systems then wants both fields to match, so the job runs only on Mondays with an odd date. Kubernetes reads the same line as "either". If you need a step and a weekday together, test the line on the system that will run it.

## Which clock does it use?

The expression has no time zone in it. The program that runs the job decides:

- **A Linux server** uses the time zone of the system, unless its cron has a setting for this. Cronie, for example, has `CRON_TZ`.
- **GitHub Actions** uses UTC unless you set `timezone` next to the schedule. The shortest interval is five minutes.
- **Kubernetes** uses the zone of its controller manager. Set `.spec.timeZone` on the CronJob if you want a certain one.

Clock changes cause trouble too. A job at 02:30 falls into the missing hour in spring in much of Europe and North America. Cronie runs the missed job straight after the change, and GitHub Actions moves it to 03:00, but other programs may skip it. In autumn an hour occurs twice, and some programs run the job twice. If that would do damage, schedule it outside those hours or use UTC.

## Lines with six fields

Quartz, Spring and AWS EventBridge use the same idea with an extra field. Quartz and Spring put seconds first, and AWS puts a year last. Quartz and AWS also count Sunday as 1, not 0. A line copied from one of them into a crontab will fail or run at the wrong time. Characters such as `?`, `L`, `W` and `#` are another sign that the line was not written for standard cron. To read a Quartz line, choose Quartz under Syntax in the [Cron Expression Parser](/cron-expression-parser).

## Read one step by step

Here is `0 22 1-7 * *`:

1. Minute 0 and hour 22 give 22:00.
2. The day of the month is 1 to 7, so only the first week of the month counts.
3. The month and the day of the week are open.

The job runs at 22:00 on the first seven days of each month. To check a line of your own, paste it into the [Cron Expression Parser](/cron-expression-parser) and compare the next run times with the dates you had in mind.

## References

- [POSIX.1-2024: crontab](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/crontab.html)
- [Debian manual: crontab(5) for cron](https://manpages.debian.org/testing/cron/crontab.5.en.html)
- [Debian manual: crontab(5) for Cronie](https://manpages.debian.org/unstable/cronie/crontab.5.en.html)
- [Cronie manual: cron(8), on clock changes](https://github.com/cronie-crond/cronie/blob/master/man/cron.8)
- [AWS: schedule types in EventBridge Scheduler](https://docs.aws.amazon.com/scheduler/latest/UserGuide/schedule-types.html)
- [GitHub Docs: events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)
- [Kubernetes: CronJob](https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/)
