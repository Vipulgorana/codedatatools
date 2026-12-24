---
headings:
  definition: When do you need HTML entities?
  steps: How to encode HTML entities
  examples: Text and its escaped form
  options: Encoding modes
showExampleSizes: false
definition: |-
  A browser reads < as the start of a tag. To show a code sample or a user's comment as text, write that character as &lt;, and treat & and quotes the same way.

  HTML Entity Encoder does this for a whole block of text. It can also replace characters outside ASCII, for systems that damage them.
steps:
  - Paste text or markup into Input text, or upload a file.
  - Choose Minimal, All non-ASCII or Named HTML5 entities.
  - The encoded text appears on the right. For more than 512 KiB, select Encode entities.
  - Copy the result into your page or template.
examples:
  - title: A link you want to display
    input: '<a href="/?a=1&b=2">Tom''s café</a>'
    note: 'The five characters that have a meaning in HTML are escaped. The letter é is left as it is in Minimal mode.'
  - title: A comment that contains a script tag
    input: 'Nice post <script>alert("hi")</script> & more'
    note: 'Placed in the body of a page, the result is displayed as written and the script does not run.'
options:
  - name: Mode
    description: 'Minimal escapes &, <, >, " and the apostrophe. All non-ASCII also writes other characters as numbers. Named HTML5 uses names such as &eacute; where one exists.'
  - name: Numeric format
    description: Decimal (&#233;) or hexadecimal (&#xe9;) for the numeric references.
errorReference:
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 10 MiB.'
  - code: OUTPUT_TOO_LARGE
    description: 'The result would be larger than 20 MiB.'
faq:
  - question: Is this enough to stop cross-site scripting?
    answer: 'Only for text in an element body or inside a quoted attribute. Script blocks, style values, unquoted attributes and URLs need other escaping. A template engine that escapes by context is safer than pasting by hand.'
  - question: Do I need to escape é or €?
    answer: 'Not on a page served as UTF-8. Use the other modes only if an older system or an email tool changes those characters.'
  - question: Why did &amp; become &amp;amp;?
    answer: 'Everything you paste is treated as text, including an existing entity. Encode once, from the original.'
  - question: How is this different from URL encoding?
    answer: 'Entities are for text inside HTML. A value in a web address uses percent codes, which the URL Encoder writes.'
relatedGuideIds:
  - escape-html
  - url-encoding
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Where the result belongs

Put the escaped text between tags, such as inside a `pre` or `code` element, or inside an attribute that is wrapped in quotes.

To reverse the step, use the [HTML Entity Decoder](/html-entity-decoder).

## Entity encoding troubleshooting

**The page shows `&lt;` to visitors.** The text was escaped twice, often once by you and once by the CMS. Paste the raw text and let one of the two do it.

**Accented letters were not changed.** Minimal mode leaves them. Choose **All non-ASCII** or **Named HTML5 entities**.

**An emoji became a number in Named mode.** It has no HTML name, so a numeric reference is written.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Result | `20 MiB` |

Your browser escapes the text. It is not uploaded to our servers, and nothing in it is rendered as HTML.
