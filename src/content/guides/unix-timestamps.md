---
title: 'Unix timestamps: units, time zones and 2038'
description: Learn how to tell seconds from milliseconds, why a converted date can land in 1970 or be a few hours off, and how to store times that stay correct.
topic: time
datePublished: 2026-12-23
dateModified: 2026-12-23
status: published
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
relatedToolIds: [unix-timestamp-converter, jwt-decoder, discord-timestamp]
---

A Unix timestamp is the number of seconds since 1 January 1970, 00:00 UTC. `1767225600` is midnight UTC at the start of 1 January 2026. The number has no time zone, so it means the same moment everywhere.

If you have a number in front of you, the [Unix Timestamp Converter](/unix-timestamp-converter) shows its date and the unit it assumed.

## Tell the unit by the number of digits

Not every program counts in seconds. For dates around today, the length gives it away:

| Digits | Unit | Common in |
| --- | --- | --- |
| 10 | Seconds | Unix tools, PHP, JWT |
| 13 | Milliseconds | JavaScript, Java |
| 16 | Microseconds | Databases, tracing tools |
| 19 | Nanoseconds | Go, metrics systems |

Older dates are shorter. A 9-digit number of seconds is a date before September 2001.

## The date is in 1970

This is the usual sign of a mixed-up unit. JavaScript expects milliseconds, so a value in seconds comes out far too early:

```js
new Date(1767225600); // 21 January 1970
new Date(1767225600 * 1000); // 1 January 2026
```

The opposite mistake gives a year tens of thousands of years ahead, or an error in languages that limit the range. A date of exactly 1 January 1970 often means that the value was 0 or missing.

## The time is a few hours off

The timestamp is right, but one side read a local time as UTC, or the other way round. Look at both steps:

- **From text to number.** `2026-03-08 09:30` has no zone, so each program guesses. Write `2026-03-08T09:30:00Z` or add an offset such as `+05:30`.
- **From number to text.** Many functions print in the zone of the machine. In Python, `datetime.fromtimestamp(t)` gives local time without saying so. `datetime.fromtimestamp(t, timezone.utc)` gives UTC.

A difference of exactly your own offset from UTC confirms it. When only the date is wrong, by one day, see [why a date shows one day early](/guides/date-off-by-one-day).

## A day is not always 86,400 seconds

Unix time counts every UTC day as 86,400 seconds and ignores leap seconds. A local day is different. In New York, 8 March 2026 has only 23 hours because the clocks go forward. Adding 86,400 seconds to its start lands at 01:00 on the next day.

To move by days, use a date library with a time zone. Add seconds only when you mean elapsed time.

## What to store

- **Something that happened**, such as a login or a payment: store the moment, as a timestamp or in a UTC column.
- **Something planned at a local time**, such as a meeting at 9:00 in Paris: store the local time and the name of the zone, `Europe/Paris`. The rules for clock changes can still change before that date.
- **A birthday or a public holiday:** store a date without a time. As a timestamp it can move by a day in another zone.

Put the unit in the name of the field, for example `created_at_ms`. It saves the next person from counting digits.

## The year 2038

A signed 32-bit number of seconds ends at `2147483647`, on 19 January 2038 at 03:14:07 UTC. Current systems mostly use 64 bits. Check old database columns, file formats and small devices, especially if they already hold dates far ahead, such as the end of a contract.

To check a value of your own, paste it into the [Unix Timestamp Converter](/unix-timestamp-converter). It shows which unit it assumed and the date in the zone you choose.

## References

- [POSIX.1-2024: seconds since the Epoch](https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/V1_chap04.html)
- [MDN: Date](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date)
- [Python: datetime.fromtimestamp](https://docs.python.org/3/library/datetime.html#datetime.datetime.fromtimestamp)
- [RFC 3339: date and time on the internet](https://datatracker.ietf.org/doc/html/rfc3339)
