---
headings:
  definition: What is Lorem Ipsum for?
  steps: How to get the amount of text you need
  examples: A paragraph, some sentences and HTML
  options: Amount and format
showExampleSizes: false
definition: |-
  It fills a layout before the real text exists. The words look like Latin but say nothing, so people judging a design look at the type and spacing and do not start reading.

  Choose how much you need. The sentences are put together at random from the words of the traditional passage, so long texts do not repeat the same paragraph.
steps:
  - Choose Paragraphs, Sentences or Words under Count by.
  - Set the Amount.
  - Turn on HTML tags if the text goes straight into a page.
  - Use Copy all, or select New Text for a different mix.
examples:
  - title: One paragraph
    input: 'unit=paragraphs count=1'
    note: 'Paragraphs have 3 to 6 sentences.'
  - title: Three list items without the familiar start
    input: 'unit=sentences count=3 start=random'
    note: 'Sentences have 6 to 14 words.'
  - title: Two paragraphs with tags
    input: 'unit=paragraphs count=2 format=html'
options:
  - name: Count by and Amount
    description: 'Up to 100 paragraphs, 500 sentences or 10,000 words.'
  - name: Start with “Lorem ipsum”
    description: 'Begins with “Lorem ipsum dolor sit amet”. Turn it off when several blocks on one page should not start alike.'
  - name: HTML tags
    description: 'Wraps each paragraph or sentence in a p element. The word and character counts leave the tags out.'
errorReference:
  - code: LOREM_INVALID_COUNT
    description: 'The amount is not a whole number, or it is above the limit for the unit.'
  - code: LOREM_INVALID_UNIT
    description: 'The unit is not paragraphs, sentences or words.'
faq:
  - question: Does Lorem Ipsum mean anything?
    answer: 'Not as it stands. It comes from a text by Cicero from 45 BC, “De finibus bonorum et malorum”, but words were cut and changed. “Lorem” is what is left of “dolorem”, which means pain.'
  - question: Can I use the text in a commercial project?
    answer: 'Yes. The words come from a text that is about two thousand years old, and this page asks for no credit.'
  - question: Will placeholder text hurt a live site?
    answer: 'It can. Search engines may index it, and visitors take the page for unfinished. Search your project for “lorem” before you publish.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## When other text is better

Lorem Ipsum has short, even words and no accents. Real text is less polite. Before you call a layout finished, also try:

- **A long name or a web address**, which cannot break where you expect.
- **German or Finnish**, where one word can be wider than a phone column.
- **Arabic or Hebrew**, if the site will support text from right to left.
- **An empty field**, because someone will leave it blank.

A screen reader also reads Lorem Ipsum aloud with the voice of the page language. In a test with users, short sentences about the real subject work better.

## Placeholder text troubleshooting

**The amount is refused.** The limit depends on the unit. 500 works for sentences and words, but not for paragraphs.

**I need a fixed number of characters.** Generate a few more words than you need and trim them while you watch the count in the [Word Counter](/word-counter).

**The text changed when I switched HTML tags on.** Every change of an option draws new text. Set the options first, then copy.

**The page shows the tags as text.** Your editor escapes HTML. Paste it in the source view, or check it first in the [HTML Viewer](/html-viewer).

## Limits and data handling<span id="limits-and-resource-protection"></span>

One run gives at most `100` paragraphs, `500` sentences or `10,000` words. The text is made in your browser, and your settings are not sent to our servers.
