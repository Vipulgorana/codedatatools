---
headings:
  steps: How to minify a stylesheet
  examples: CSS before and after
  options: The cleanup option
definition: |-
  CSS Minifier removes comments, line breaks and spaces that a browser does not need. Rules and declarations stay in the same order, so the cascade is not rearranged.

  It is a conservative minifier. Colors are not shortened, 0px stays 0px, and duplicate rules are not merged. A few newer CSS patterns need spaces that it removes. They are listed under known problems below, so test the result before you publish it.
steps:
  - Paste your CSS into Input CSS, or upload a .css file.
  - Leave Safe restructure cleanup off for the first run. It is under Options.
  - Select Minify CSS, or press Ctrl+Enter (⌘+Enter on a Mac).
  - Compare the size in the status bar, then copy the result or download it. An uploaded theme.css is saved as theme.min.css.
examples:
  - title: A card component with a media query
    input: |
      /*! Acme UI 2.4 | MIT */
      /* Card grid */
      .card {
        padding: 16px 24px;
        width: calc(100% - 2rem);
      }

      @media screen and (min-width: 48em) {
        .card :hover {
          color: #004499;
        }
      }
    note: 'The license comment starts with /*! and is kept, while the other comment goes. Three spaces have a meaning and stay: around the minus in calc(), after "and", and before :hover, where removing it would select the card itself instead of the elements inside it.'
  - title: Fallback values and an empty custom property
    input: |
      :root {
        --shadow: ;
      }
      .btn {
        background: #0a7d55;
        background: oklch(0.52 0.12 160);
      }
    note: 'Both backgrounds stay, because older browsers use the first and ignore the second. The space in --shadow also stays, since it gives the property a valid empty value.'
options:
  - name: Safe restructure cleanup (off by default)
    description: 'Also removes empty rules such as .old {} and the semicolon before a closing brace. It can stop with a false error when an empty rule is the first thing inside a media query.'
  - name: Auto-process on input (off by default)
    description: Minifies shortly after you stop typing, for input up to 512 KiB.
errorReference:
  - code: CSS_EMPTY_INPUT
    description: 'Input is empty or contains whitespace only.'
  - code: CSS_UNCLOSED_COMMENT
    description: 'A /* ... */ comment was opened without a matching closing */.'
  - code: CSS_UNCLOSED_STRING
    description: 'A quoted string literal was left unclosed.'
  - code: CSS_UNCLOSED_BRACE
    description: 'One or more opening { braces have no matching closing }.'
  - code: CSS_UNEXPECTED_CLOSE_BRACE
    description: 'A closing } has no matching opening {. With Safe restructure cleanup on, an empty rule at the start of a block can also cause this.'
  - code: CSS_UNCLOSED_PAREN
    description: 'Unbalanced () or [] bracket inside selectors, functions, or at-rules.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB CSS Minifier limit.'
  - code: INPUT_TOO_DEEP
    description: 'Block nesting exceeds the 2,500-level limit.'
  - code: INPUT_TOO_COMPLEX
    description: 'Token count exceeds 1,500,000 CSS tokens.'
  - code: OUTPUT_TOO_LARGE
    description: 'Minified output exceeds the 20 MiB cap.'
faq:
  - question: What does this minifier leave alone?
    answer: 'Everything that is not a comment or a space. It keeps long color values, units on zero, repeated declarations, vendor prefixes and the order of all rules. Build tools such as Lightning CSS or cssnano go further, and they need more testing in return.'
  - question: Why is a comment still in the output?
    answer: 'It starts with /*!, which is the usual mark for license text that must stay with the code. Change the start to /* to have it removed.'
  - question: Do I still need gzip or Brotli?
    answer: 'Yes. Minifying removes characters from the file, and compression then makes the transfer smaller. Compression usually saves more on CSS, so set it up on the server first.'
  - question: Can I minify SCSS or Less with this tool?
    answer: 'No. Compile it to CSS first. A // comment is the biggest risk, because it is not a CSS comment. The line break after it is removed, and the browser then ignores the rule that follows.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Known problems with newer CSS

The minifier decides which spaces to keep from a fixed list of cases. These patterns are not on it, and the output has a **different meaning** or stops working. No error is shown.

| CSS | Output | Effect |
| --- | --- | --- |
| `.menu { & .item {…} }` | `&.item` | Matches `.menu.item` instead of an item inside the menu |
| `@container sidebar (min-width: 20em)` | `sidebar(min-width:20em)` | The browser ignores the whole block |
| `@scope (.a) to (.b)` | `to(.b)` | The browser ignores the whole block |
| `abs(1px - 2px)`, `mod(5px + 1px, 2px)`, `hypot(1px + 2px)` | `abs(1px-2px)` and so on | The value becomes invalid |
| `-webkit-calc(100% - 10px)` | `-webkit-calc(100%-10px)` | The value becomes invalid |

Two of them are easy to avoid. Write `.menu { .item {…} }` without the `&`, and put a `calc()` inside functions such as `abs()`. Plain `calc()`, `min()`, `max()` and `clamp()` keep their spaces.

Search your file for `& `, `@container`, `@scope` and those function names before you minify. If it uses them, a minifier from your build tool is the better choice.

## CSS minifier errors and troubleshooting

The tool checks that brackets, quotes and comments are closed. It does not check property names or values, so `colr: red` passes without a message.

**Unclosed "{" brace block in CSS.** A rule is missing its closing brace. The position points to the opening brace of the innermost open rule:

<pre tabindex="0"><code>@media print {
  .sidebar { display: none;
}</code></pre>

Here the brace on the last line closes `.sidebar`, and the media query on line 1 stays open.

**Unterminated CSS string literal.** A quote was opened and not closed, often in `content: "` or a font name.

**Unexpected "}" with no matching "{".** There is one closing brace too many. If your braces are balanced and **Safe restructure cleanup** is on, turn it off. `@media print { .ad { } }` fails only with that option.

To find a structural mistake in a long file, run it through the [CSS Formatter](/css-formatter) first and look for rules at the wrong indentation.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB`. Copy and Download still give you everything |

Stylesheets above `128 KiB` are processed in a background thread for at most `30 s`.

The CSS stays in your browser and is not sent to our servers. The site remembers your **Auto-process on input** choice, not the code.
