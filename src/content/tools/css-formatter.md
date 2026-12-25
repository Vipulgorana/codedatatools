---
headings:
  definition: 'Readable CSS that behaves the same'
  steps: How to format CSS
  examples: Minified CSS and the indented result
  options: Indentation options
showExampleSizes: false
definition: |-
  A production stylesheet is usually one line per file. CSS Formatter gives each rule its own block and each declaration its own line, so you can find the rule that affects an element.

  The order of rules and declarations is left alone, because the cascade depends on it.
steps:
  - Paste CSS into Input CSS, or upload a .css file.
  - Choose 2 spaces, 4 spaces or Tab under Indentation.
  - Read the indented rules on the right. A stylesheet above 512 KiB is formatted when you select Format CSS.
  - Copy or download the formatted stylesheet.
examples:
  - title: A button with a media query
    input: '.btn{color:#fff;background:var(--brand,#06c)}.btn:hover,.btn:focus-visible{filter:brightness(1.1)}@media (max-width:600px){.btn{width:100%}}'
    note: 'The rules inside the media query are indented one level. The custom property and its fallback are unchanged.'
  - title: Nested rules
    input: '.card{color:red;color:color(display-p3 1 0 0);&:hover{opacity:.8}& .x{top:calc(100% - 2px)}}'
    note: 'Both color declarations stay, so the fallback for older browsers still works. Nested selectors are indented inside their parent.'
options:
  - name: Indentation
    description: 2 spaces (default), 4 spaces or a tab for each level.
errorReference:
  - code: CSS_EMPTY_INPUT
    description: 'There is nothing here except spaces or line breaks.'
  - code: CSS_UNCLOSED_COMMENT
    description: 'A comment starts with /* and never ends.'
  - code: CSS_UNCLOSED_STRING
    description: 'A quoted string has no closing quote.'
  - code: CSS_UNCLOSED_BRACE
    description: 'A { is never closed.'
  - code: CSS_UNEXPECTED_CLOSE_BRACE
    description: 'A } has no matching {.'
  - code: CSS_UNCLOSED_PAREN
    description: 'A round or square bracket is not closed, or closed without being opened.'
  - code: INPUT_TOO_LARGE
    description: 'The stylesheet is larger than 10 MiB.'
  - code: INPUT_TOO_DEEP
    description: 'Blocks are nested more than 2,500 levels deep.'
  - code: INPUT_TOO_COMPLEX
    description: 'The input has more than 1,500,000 words, numbers and signs.'
  - code: OUTPUT_TOO_LARGE
    description: 'The result would be larger than 20 MiB.'
faq:
  - question: Are missing semicolons added?
    answer: 'No. A block that ends without a semicolon stays that way. It is valid CSS.'
  - question: Does it report wrong property names?
    answer: 'No. A line such as colr red is formatted as written. The check covers only unclosed braces, brackets, strings and comments, so use your browser developer tools for the rest.'
  - question: Can it format SCSS or Less?
    answer: 'It is made for CSS. Syntax that only a preprocessor understands may be laid out wrongly, for example line comments that start with two slashes.'
  - question: Is sorting properties an option?
    answer: 'No. Reordering can change the result when shorthand and longhand properties overlap.'
relatedGuideIds: [css-minify-gzip, html-whitespace]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Finding a rule in a minified bundle

Format the file, then search the result for the class name shown in your browser developer tools. A class that appears in several blocks, including inside media queries, is often the reason a style does not apply: a later rule with equal specificity wins.

To make the file small again, use the [CSS Minifier](/css-minifier).

## Stylesheet troubleshooting

**Unclosed brace.** The position is the `{` that was never closed, which can be far above the end of the file.

**A string has no closing quote.** Look for a missing quote in a `content` or `url()` value.

**A stray `;` on its own line.** The source has two semicolons in a row. It does no harm and can be deleted.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Nesting | `2,500` levels |
| Generated CSS | `20 MiB` |

The stylesheet is formatted on your device and is not sent to our servers. No file named in `url()` or `@import` is requested.
