---
headings:
  definition: 'Clean indentation without new gaps'
  steps: How to format HTML
  examples: Compact HTML and the indented result
  options: Indentation and attribute wrapping
showExampleSizes: false
definition: |-
  HTML Formatter breaks markup into lines and indents each block element under its parent. Inline tags such as strong and a stay within their sentence, because a new line there could add a space on screen.

  The result is shown as text. Nothing in it is rendered or run.
steps:
  - Paste markup into Input HTML, or upload an .html file.
  - Choose the indentation, and set Wrap attributes at if you want long tags split.
  - Look at the indented markup. A page above 512 KiB is formatted when you select Format HTML.
  - Read any warnings about tags, then copy or download.
examples:
  - title: A navigation list
    input: '<ul class="nav"><li><a href="/">Home</a></li><li><a href="/docs">Docs</a> <span>new</span></li></ul>'
    note: 'Each list item gets a line. The space between the link and the span is kept.'
  - title: Content that must not move
    input: |
      <div><pre>  line 1
          indented</pre><script>if (a<b) {  go() }</script></div>
    note: 'The white space inside pre and the code inside script are copied exactly.'
options:
  - name: Indentation
    description: 2 spaces (default), 4 spaces or a tab.
  - name: Wrap attributes at
    description: A tag longer than 80, 100 or 120 characters gets one attribute per line. Single line turns this off.
errorReference:
  - code: HTML_EMPTY_INPUT
    description: 'There is nothing here except spaces or line breaks.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 10 MiB.'
  - code: INPUT_TOO_DEEP
    description: 'Elements are nested more than 1,000 levels deep.'
  - code: INPUT_TOO_COMPLEX
    description: 'The page has more than 500,000 tags and pieces of text.'
  - code: OUTPUT_TOO_LARGE
    description: 'The result would be larger than 20 MiB.'
  - code: HTML_UNCLOSED_COMMENT
    description: 'Warning. An HTML comment is missing its closing "-->".'
  - code: HTML_UNCLOSED_RAW_ELEMENT
    description: 'Warning. A pre, textarea, script or style element has no closing tag.'
  - code: HTML_UNCLOSED_TAG
    description: 'Warning. An element was opened and never closed.'
  - code: HTML_UNEXPECTED_CLOSING_TAG
    description: 'Warning. A closing tag has no matching open element.'
faq:
  - question: Can I leave out closing li or p tags?
    answer: 'Yes, where HTML allows it. The formatter ends a list item, paragraph, table cell or option at the same place as a browser does. It does not write the missing tag for you.'
  - question: Does it repair broken markup?
    answer: 'No. It never adds or removes tags. A warning tells you where to look.'
  - question: Is extra space in text kept?
    answer: 'Runs of spaces and line breaks in ordinary text are reduced to one space, which looks the same in a browser unless CSS keeps white space.'
  - question: Are tag names lower-cased?
    answer: 'No. Names, attributes and quoting stay as you wrote them.'
relatedGuideIds: [html-whitespace]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Checking the structure

Indentation makes a wrongly closed tag easy to spot: the lines after it sit deeper or shallower than they should. Start at the first warning, because one missing tag often causes the ones that follow.

Some closing tags are optional in HTML. `<div><p>one<p>two</div>` is valid, and the two paragraphs are shown side by side without a warning.

To see the result as a page, open it in the [HTML Viewer](/html-viewer).

## Markup troubleshooting

**A layout changed after formatting.** Line breaks between elements can show as spaces between inline-block items. Compare before you replace a source file.

**Unexpected closing tag.** Nothing with that name is open at that point, often because two tags were closed in the wrong order. For `</p>`, look for a list, table or `div` inside the paragraph: a browser ends the paragraph before it.

**Template syntax looks odd.** Placeholders such as `{{ name }}` are treated as ordinary text. Tags produced by template logic may not pair up.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Nesting | `1,000` levels |
| Nodes | `500,000` |

Markup is formatted in your browser and is not sent to our servers. Scripts inside it are not executed, and linked files are not loaded.
