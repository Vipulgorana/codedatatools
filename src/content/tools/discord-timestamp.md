---
headings:
  definition: 'A time that fits every reader'
  steps: 'Make a timestamp code'
  examples: 'Two event announcements'
  options: 'Date and zone'
showExampleSizes: false
definition: |-
  A Discord timestamp is a short code such as <t:1768590000:F>. Paste it into a message and every reader sees the moment in their own time zone and language, so nobody has to convert from yours.

  This page builds the code from a date and a time and shows all nine styles side by side.
steps:
  - 'Pick the date and time of the event.'
  - 'Check the time zone. It starts with the one of your device.'
  - 'Copy the style you like and paste it into Discord.'
examples:
  - title: 'A raid on Friday evening'
    input: '2026-01-16 20:00 Europe/Berlin'
    note: '20:00 in Berlin is the same moment as 19:00 in London. The code holds the moment, not the clock reading.'
  - title: 'A release call across the ocean'
    input: '2026-07-08 09:30 America/New_York'
    note: 'New York uses summer time in July, which is taken into account.'
options:
  - name: 'Date and time'
    description: 'The moment as it reads on a clock in the chosen zone.'
  - name: 'Time zone'
    description: 'Search by city or region. The buttons for now, one hour, tomorrow and a week fill the date for you.'
errorReference:
  - code: DISCORD_INVALID_DATE
    description: 'The date or time is incomplete or does not exist.'
  - code: DISCORD_UNKNOWN_ZONE
    description: 'The name is not a time zone.'
  - code: DISCORD_NO_SUCH_TIME
    description: 'Warning. The clocks skip over this time when summer time starts.'
faq:
  - question: 'What does the R style show?'
    answer: 'A countdown or the time passed, such as "in 3 days". Discord updates it while the message is on screen.'
  - question: 'Why do I see another format than my friend?'
    answer: 'Discord writes the date in the language and clock of each reader''s app. The previews here use your browser''s language.'
  - question: 'Does it work in an event title or a channel name?'
    answer: 'No. Discord turns the code into a date in messages and in some descriptions, but not in names.'
relatedGuideIds: [unix-timestamps]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Which style to use

Use F when the weekday matters, t when everyone knows the day, and R for a countdown. Posting F and R together answers both "when" and "how soon".

## Timestamp troubleshooting

**The code shows as text.** It needs the angle brackets and must not stand inside a code block.

**The time is an hour off.** Check the zone field. A city name follows summer time; a fixed offset from a chat message often does not.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The code is worked out in your browser. Nothing is sent to our servers or to Discord.
