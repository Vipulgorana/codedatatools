---
title: 'Why a JavaScript date is one day off'
description: new Date('2026-03-05') shows March 4 in New York and toISOString() loses a day in Berlin. See which strings are read as UTC and how to keep the day.
topic: time
datePublished: 2026-12-24
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds:
  - unix-timestamp-converter
  - time-zone-converter
  - age-calculator
  - date-calculator
---

`new Date('2026-03-05')` means midnight in UTC, not midnight where you are. In New York that is still the evening of March 4, so the page shows the day before. In Berlin or Mumbai the same line looks correct, which is why the bug often comes from a user on another continent.

To see which day a stored timestamp falls on for a user, paste it into the [Unix Timestamp Converter](/unix-timestamp-converter) and choose their time zone.

## Which strings are read as UTC?

One small difference in the string changes the result. We ran each line in Node.js 22 with the time zone set to New York:

| Text passed to `new Date()` | Result in New York |
| --- | --- |
| `2026-03-05` | March 4, 19:00 |
| `2026-03-05T00:00` | March 5, 00:00 |
| `2026-03-05T00:00:00Z` | March 4, 19:00 |
| `2026/03/05` | March 5, 00:00 |
| `2026-3-5` | March 5, 00:00 |

A date alone in the form `YYYY-MM-DD` is UTC. As soon as there is a time without a zone, it's local time. The JavaScript standard says so for these two forms. The last two rows aren't covered by it. Browsers happen to read them as local time, so don't build on that.

Look at the first and the last row. Somebody removes the zeros from the month and the day, and the bug is gone, until somebody else puts them back.

## The other direction loses a day too

East of London it happens when you turn a date into text:

```js
const due = new Date(2026, 2, 5); // March 5, midnight, local time

due.toISOString();
// New York: 2026-03-05T05:00:00.000Z
// Berlin:   2026-03-04T23:00:00.000Z
// Mumbai:   2026-03-04T18:30:00.000Z
```

`toISOString()` always writes UTC. If you cut off the first ten characters to get the day, users in Berlin and Mumbai get March 4. `JSON.stringify()` calls the same function, so a date in a request body has the same problem.

## Fixes that work

**Show a date that came as `YYYY-MM-DD`.** Read it as UTC and show it as UTC:

```js
new Date('2026-03-05').toLocaleDateString('en-US', { timeZone: 'UTC' });
// 3/5/2026 everywhere
```

**Get the local day as text.** Take it from the local parts of the date:

```js
const pad = (n) => String(n).padStart(2, '0');
const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
```

Don't forget the `+ 1`. Months start at 0.

**Read a date field in a form.** Use `input.value`, which is already the text `2026-03-05`. `input.valueAsDate` gives you midnight UTC, and with it the bug from the top of this page.

**Use a type without a time.** `Temporal.PlainDate` holds a day and nothing else, so no time zone can move it:

```js
Temporal.PlainDate.from('2026-03-05').toLocaleString('en-US'); // 3/5/2026
```

It worked in Chromium 159. Node.js 22 doesn't have it, and older browsers don't either, so check your targets or load a polyfill.

## Should this be a date or a moment?

Many of these bugs begin one step earlier, when a day is stored as a point in time.

- A birthday, a holiday or a due date is a day. Keep it as the text `2026-03-05`, or in a `DATE` column.
- A login, a payment or a message happened at a moment. Store it in UTC and convert it for display.

If you save a birthday as a timestamp, somebody will celebrate a day early.

## Find out where the day gets lost

Take the value out of the request or the database and paste it into the [Unix Timestamp Converter](/unix-timestamp-converter). Compare UTC with the user's time zone. If the time is exactly 00:00 in UTC, a date was read as UTC. If it is 00:00 in the user's zone, the value is right and only the display is wrong.

To see the bug on your own computer, start Node.js in another zone:

```sh
TZ=America/New_York node -p "new Date('2026-03-05').toString()"
```

In Chrome, open the developer tools and set the location in the **Sensors** panel. It changes the time zone as well.

## References

- [ECMAScript: Date time string format](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-date-time-string-format)
- [MDN: Date() constructor](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/Date)
- [MDN: Temporal.PlainDate](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/PlainDate)
- [Chrome for Developers: Sensors](https://developer.chrome.com/docs/devtools/sensors)
