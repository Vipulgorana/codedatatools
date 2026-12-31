---
headings:
  definition: What is Lorem Ipsum for?
  steps: How to get the amount of text you need
  examples: A paragraph, some sentences and HTML
  options: Amount and format
showExampleSizes: false
definition: |-
  It fills a layout before the real text exists. The words look like Latin but say nothing, so people look at the type and spacing instead of starting to read.

  The sentences are mixed at random from the words of the traditional passage, so even a long text doesn't repeat the same paragraph.
steps:
  - Choose Paragraphs, Sentences or Words under Count by, and set the Amount.
  - Turn on HTML tags if the text goes straight into a page.
  - Use Copy all, or select New text for a different mix.
examples:
  - title: One paragraph
    input: unit=paragraphs count=1
    shown: Count by Paragraphs, Amount 1
    note: Paragraphs have 3 to 6 sentences.
  - title: Three list items without the familiar start
    input: unit=sentences count=3 start=random
    shown: Count by Sentences, Amount 3, Start with “Lorem ipsum” off
    note: Sentences have 6 to 14 words.
  - title: Two paragraphs with tags
    input: unit=paragraphs count=2 format=html
    shown: Count by Paragraphs, Amount 2, HTML tags on
options:
  - name: Count by and Amount
    description: Up to 100 paragraphs, 500 sentences or 10,000 words.
  - name: Start with “Lorem ipsum”
    description: Begins with “Lorem ipsum dolor sit amet”. Turn it off when several blocks on one page should not start alike.
  - name: HTML tags
    description: Wraps each paragraph or sentence in a p element. The word and character counts leave the tags out.
errorReference:
  - code: LOREM_INVALID_COUNT
    description: The amount is not a whole number, or it is above the limit for the unit.
  - code: LOREM_INVALID_UNIT
    description: The unit is not paragraphs, sentences or words.
faq:
  - question: Does Lorem Ipsum mean anything?
    answer: Not as it stands. It comes from a text by Cicero from 45 BC, “De finibus bonorum et malorum”, but words were cut and changed. “Lorem” is what is left of “dolorem”, which means pain.
  - question: Can I use the text in a commercial project?
    answer: Yes. The words come from a text that is about two thousand years old, and you don't have to credit us.
  - question: Will placeholder text hurt a live site?
    answer: It can. Search engines may index it, and visitors will think the page is unfinished. Search your project for “lorem” before you publish.
relatedGuideIds: [character-count]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## When other text is better

Lorem Ipsum has short, even words and no accents. Real text is less polite, so before you call a layout finished, also try:

- **A long name or a web address**, which can't break where you expect.
- **German or Finnish**, where one word can be wider than a phone column.
- **Arabic or Hebrew**, if the site will support text from right to left.
- **An empty field**, because someone will leave it blank.

If you need a fixed number of characters, generate a little too much and trim it while you watch the count in the [Word Counter](/word-counter).

## Limits and privacy<span id="limits-and-resource-protection"></span>

One run gives at most `100` paragraphs, `500` sentences or `10,000` words. Every change of an option draws new text, so set the options first and copy last. The text is made in your browser, not on our servers.
