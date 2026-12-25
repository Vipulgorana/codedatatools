---
headings:
  definition: 'A character that shows nothing'
  steps: 'Copy an invisible character'
  examples: 'What a pasted blank contains'
  options: 'Which one to take'
showExampleSizes: false
definition: |-
  Some characters have a place in Unicode but no visible shape. Apps that refuse an empty name or an empty message often accept them, because for the computer the field isn't empty.

  Most people want the Hangul filler. It counts as a letter, so programs don't cut it off like a space.
steps:
  - 'Set how many you need. One is enough in most cases.'
  - 'Select Copy next to a character.'
  - 'Paste it where you want the blank.'
  - 'If it doesn''t work, paste it into the test field here to see whether it survived, and try another one.'
examples:
  - title: 'Hangul filler'
    input: "\u3164"
    note: 'One character with 3 bytes. It looks empty, but the input isn''t.'
  - title: 'A name with a hidden space in it'
    input: "Mia\u200bB"
    note: 'Three letters, something you can''t see, and one more letter. A search for MiaB finds nothing.'
options:
  - name: 'How many'
    description: 'From 1 to 1,000 of the same character in one go.'
  - name: 'Test field'
    description: 'Lists what a text contains, and says if a site would treat it as empty.'
errorReference:
  - code: BLANK_EMPTY_INPUT
    description: 'The text is really empty. Nothing was pasted.'
  - code: BLANK_TRIMMED
    description: 'Warning. A site that removes spaces at both ends has nothing left.'
faq:
  - question: 'Does it work in every app?'
    answer: 'No. Each app decides which characters it takes, and some changed their rules because of blank names. If the Hangul filler is refused, try the Braille blank.'
  - question: 'Why does a normal space not work?'
    answer: 'Most forms remove spaces at the start and the end. If the field contains only spaces, nothing is left. The no-break space, em space and thin space have the same problem.'
  - question: 'Will the others see a box or a question mark?'
    answer: 'That can happen when a font lacks the character. Old phones and some games show a small box.'
  - question: 'Can a blank name get me into trouble?'
    answer: 'Some games and communities forbid names that can''t be read or reported. Check the rules if the account matters to you.'
relatedGuideIds: [invisible-characters]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Which character does what?

| Character | Takes room | Cut off by forms |
| --- | --- | --- |
| Hangul filler | yes | no |
| Braille blank | yes | no |
| Zero width space | no | no |
| Word joiner | no | no |
| No-break space | yes | yes |
| Em space | yes | yes |
| Thin space | yes | yes |

## Invisible character troubleshooting

**The app says the name is empty.** It knows this character. Try the Braille blank, or put the character between two visible ones.

**Something hidden is in my text and I want it out.** The [Invisible Character Detector](/invisible-character-detector) shows where it is and gives you a clean copy.

**Copying does nothing.** The browser may have blocked the clipboard. Allow it for this site in the address bar.

**A login fails after pasting.** Hidden characters in a user name or password count like any other. Type the text by hand.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Copying and checking happen in your browser. What you paste into the test field is not sent or stored.
