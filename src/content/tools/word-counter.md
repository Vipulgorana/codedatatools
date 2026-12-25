---
headings:
  definition: What does the word counter measure?
  steps: How to count words and characters
  examples: Text and its counts
  options: Counting while you type
showExampleSizes: false
definition: |-
  Words, characters, bytes, sentences, paragraphs and reading time, all for the same text. You need different ones for different limits: an essay may allow 500 words, a post 280 characters and a database column 255 bytes.

  An emoji counts as one character, even one like the family emoji that is really several joined together.
steps:
  - Paste your text into Input text, or upload a .txt or .md file.
  - Watch the numbers while you edit.
  - Read the figure that matches your limit, then copy the summary or download it as JSON.
examples:
  - title: A note for the neighbors
    input: |
      Dear neighbors,

      the café on our street closes in March 😢. The owner is looking for someone who wants to keep the café open. Do you know anyone? Please tell the owner, or leave a note at the café.
    note: 'Café is the word used most. Each é takes two bytes and the emoji takes four, so there are more bytes than characters.'
  - title: One English sentence
    input: 'Fast, browser-local word counting without external network requests.'
    note: 'Hyphenated browser-local counts as two words here. Some editors count it as one.'
options:
  - name: Update as you type
    description: Counts again after you stop typing.
  - name: Leave out common English words
    description: On by default. Hides words such as the, and or is from the list of most used words. The word count itself does not change.
errorReference:
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 10 MiB.'
faq:
  - question: Why does my word processor give another number?
    answer: 'Programs disagree about hyphens, numbers and text without spaces. If a submission has a strict limit, use the counter that the recipient uses.'
  - question: How is reading time calculated?
    answer: 'At 200 words per minute. Allow more for technical text, and more again if you''re going to read it aloud.'
  - question: How is a sentence counted?
    answer: 'By the browser rules for sentence breaks, so abbreviations such as "Dr." can add one. That''s why the figure is marked as approximate.'
  - question: What is a paragraph here?
    answer: 'A block of text separated from the next by at least one empty line.'
relatedGuideIds: [character-count]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Which number to use

| Limit is in | Read |
| --- | --- |
| Words | Words |
| Visible characters | Characters |
| Storage or an API size | UTF-8 bytes |

Social networks apply their own rules to links and emoji, so check in their editor before you publish.

To change the capitalization of the text you counted, use the [Case Converter](/case-converter).

If the character count seems too high, remember that it includes spaces and line breaks. There's a second figure without spaces. Bytes can be much higher than characters, because accented, Asian and emoji characters take 2 to 4 bytes each.

## Most used words

The ten words you use most are listed below the figures, which makes it easy to spot one you repeat too often. Uppercase and lowercase count as the same word, but `test` and `tests` are listed separately. Numbers are left out.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `512 KiB` |

Your draft stays in your browser and is not sent to our servers.
