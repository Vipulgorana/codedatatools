---
heading: Which one answers your question?
---

| Your question | Use |
| --- | --- |
| Why does my pattern match nothing, or too much? | [Regex Tester](/regex-tester) |
| When will this cron job run next? | [Cron Expression Parser](/cron-expression-parser) |
| Which date is `1767225600`? | [Unix Timestamp Converter](/unix-timestamp-converter) |
| What time is that for a colleague abroad? | [Time Zone Converter](/time-zone-converter) |
| How many days are left? | [Date Calculator](/date-calculator) |
| Was my download damaged? | [Hash Generator](/hash-generator) |
| How do I write this curl command in Python? | [cURL Converter](/curl-converter) |
| What does error 502 want from me? | [HTTP Status Codes](/http-status-codes) |
| What does `chmod 640` allow? | [Chmod Calculator](/chmod-calculator) |
| How many addresses are in a /26? | [Subnet Calculator](/subnet-calculator) |
| What is `0x1F4` in decimal? | [Number Base Converter](/number-base-converter), or the [hex calculator](/hex-calculator) to work with it |
| Why does my 1 TB disk show 931 GB? | [Data Size Converter](/data-size-converter) |
| When was this UUID made? | [UUID and ULID Decoder](/uuid-decoder) |
| Is a key on my keyboard broken? | [Keyboard Tester](/keyboard-tester) |
| How do I draw a flowchart from text? | [Mermaid Editor](/mermaid-editor) |

## Test it where it will run

A result here is right for the rules named on the page. Your program may follow others. The Regex Tester uses JavaScript, and Python or Go differ in [a few places](/guides/regex-different-languages). Cron on a server uses the time zone of that server. Before you rely on a pattern or a schedule, try it once in the real place.

## Seconds or milliseconds?

A timestamp for today has 10 digits in seconds and 13 in milliseconds. If a date comes out in January 1970, the program expected milliseconds and got seconds. The guide on [Unix timestamps](/guides/unix-timestamps) covers this and the other usual mix-ups.
