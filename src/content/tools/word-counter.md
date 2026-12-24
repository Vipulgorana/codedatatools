---
headings:
  definition: What does the word counter measure?
  steps: How to count words and characters
  examples: Text and its counts
  options: Automatic counting
showExampleSizes: false
definition: |-
  Different limits count different things. A form may allow 280 characters, a database column 255 bytes and an essay 500 words. Word Counter shows all of these for the same text.

  It uses the browser's text segmentation, so one emoji is one character even when it is built from several code points.
steps:
  - Paste your text into Input text, or upload a .txt or .md file.
  - Select Count Words.
  - Read the figure that matches your limit, then copy the summary or download it as JSON.
examples:
  - title: Emoji, accents and Japanese
    input: |
      Launch notes 🚀: 👨‍👩‍👧‍👦 café é.

      日本語の文章テスト。
    note: 'The family emoji counts as one character but takes 25 bytes. The Japanese sentence is split into words although it has no spaces.'
  - title: One English sentence
    input: 'Fast, browser-local word counting without external network requests.'
    note: 'Hyphenated browser-local counts as two words here. Some editors count it as one.'
options:
  - name: Auto-count on input
    description: Off on first visit. Counts again after you stop typing.
  - name: Leave out common English words
    description: On by default. Hides words such as the, and or is from the list of most used words. The word count itself does not change.
errorReference:
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB Word Counter limit.'
faq:
  - question: Why does my word processor give another number?
    answer: 'Programs disagree about hyphens, numbers and text without spaces. If a submission has a strict limit, use the counter that the recipient uses.'
  - question: How is reading time calculated?
    answer: 'At 200 words per minute. Technical text is often read more slowly, and speaking aloud takes longer still.'
  - question: How is a sentence counted?
    answer: 'By the browser rules for sentence breaks, so abbreviations such as "Dr." can add one. The figure is labelled approximate.'
  - question: What is a paragraph here?
    answer: 'A block of text separated from the next by at least one empty line.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Which number to use

| Limit is in | Read |
| --- | --- |
| Words | Words |
| Visible characters | Characters |
| Storage or an API size | UTF-8 bytes |

Social networks apply their own rules to links and emoji, so check in their editor before you publish.

To change the capitalization of the text you counted, use the [Case Converter](/case-converter).

## Most used words

Below the figures is a list of the ten words you use most, with the number of times. It helps to spot a word that you repeat too often. Capital and small letters count as the same word, but `test` and `tests` are listed apart. Numbers are left out.

## Counting troubleshooting

**The character count is higher than expected.** Line breaks and spaces are included. Look at the figure without spaces.

**Bytes are much higher than characters.** Accented, Asian and emoji characters take 2 to 4 bytes each.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Automatic processing | Up to `512 KiB` |

Your draft is counted in your browser and is not sent to our servers.
