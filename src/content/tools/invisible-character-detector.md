---
headings:
  definition: 'Text that looks right and still fails'
  steps: 'Find hidden characters in a text'
  examples: 'Two texts with something hidden'
  options: 'Settings'
showExampleSizes: false
definition: |-
  Two words look the same, but the search finds only one. A line of code is correct, and the compiler still complains. Often a character is in the way that you can't see, copied from a website, a PDF or a chat.

  Paste the text here. You get a list of the hidden characters with their places, and a copy without them.
steps:
  - 'Paste the text, or drop a file.'
  - 'Select Find hidden characters.'
  - 'Open the list and select an entry to jump to the place.'
  - 'Copy the clean text, or set Hidden characters to Show as codes to see them in the line.'
examples:
  - title: 'An order number that isn''t found'
    input: "Order\u00a0A-7731\u200b\nTotal:\u00a0\u00a0120 EUR"
    note: 'There are three no-break spaces and a zero width space after the number. The spaces become normal ones, and the zero width space goes.'
  - title: 'Emoji and joiners'
    input: "\ud83d\udc69\u200d\ud83d\udcbb fixed the bug\u200b."
    note: 'The first joiner holds the woman and the laptop together, so it stays. The zero width space before the period has no job.'
options:
  - name: 'Hidden characters'
    description: 'Take out, or show as codes such as [U+200B] in the text.'
  - name: 'Plain quotes and dashes'
    description: 'Off by default. Curly quotes, long dashes and … become the characters on your keyboard, which code and spreadsheets expect.'
errorReference:
  - code: HIDDEN_CHARACTER
    description: 'Warning. A kind of hidden character, how often it occurs and where it comes first.'
  - code: HIDDEN_NONE
    description: 'Info. Nothing is hidden in this text.'
  - code: HIDDEN_KEPT
    description: 'Info. Joiners that an emoji or a word in Persian, Hindi and similar scripts needs. They stay in the text.'
  - code: INPUT_TOO_LARGE
    description: 'The text is larger than 10 MiB.'
faq:
  - question: 'Where do these characters come from?'
    answer: 'Websites use no-break spaces to keep words together and zero width spaces to break long links. Word processors add soft hyphens. Chat apps and PDFs bring direction marks.'
  - question: 'Do they show that a text was written by AI?'
    answer: 'No. They come from web pages, editors and phones in ordinary use, so you can''t tell the author from them.'
  - question: 'Can they be dangerous?'
    answer: 'In code, yes. Direction marks can make a line look different from what the compiler reads. The attack is known as Trojan Source, and many editors warn about it now.'
  - question: 'Are tabs and line breaks reported?'
    answer: 'No. They are normal in a text and stay as they are.'
relatedGuideIds: [invisible-characters]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## What happens to each kind

| Found | In the clean text |
| --- | --- |
| No-break, thin and other special spaces | a normal space |
| Line and paragraph separators | a line break |
| Zero width characters, direction marks, soft hyphens, control characters | gone |
| Joiners inside emoji and in scripts that need them | kept |

## Hidden character troubleshooting

**The text still doesn't match.** Two letters can look alike and be different, such as the Latin and the Cyrillic a. This page doesn't look for those. Compare the two texts with [Text Diff](/text-diff).

**Arabic or Hebrew text looks out of order now.** The direction marks were there for a reason. Keep the original for text that mixes both directions.

**A CSV file has a strange first column name.** That is a byte order mark at the start of the file, U+FEFF. It is taken out here.

**A number now breaks over two lines.** French and other languages write 10 000 with a narrow no-break space, which keeps both parts together. A normal space doesn't.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `1 MiB` |
| Output preview | Up to `1 MiB` |

The text is checked in your browser and not sent to our servers.
