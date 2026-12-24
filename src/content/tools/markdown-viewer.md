---
headings:
  definition: What does a Markdown viewer show?
  steps: How to preview Markdown and get the HTML
  examples: Markdown and the HTML it becomes
  options: HTML output options
showExampleSizes: false
definition: |-
  Markdown Viewer shows a README, a note or a draft as a formatted page while you type, and gives you the same document as HTML.

  It follows the CommonMark specification and adds the GitHub features people use most: tables, task lists, strikethrough and links made from bare web addresses.
steps:
  - Type or paste into Markdown, or upload an .md file. The preview follows your typing.
  - Select HTML above the result to see the markup, and Preview to go back.
  - Use Copy HTML or Download to take the HTML with you.
  - For a file that opens on its own in a browser, set HTML output to Full page first.
examples:
  - title: README with a table and a task list
    input: |
      # Weather CLI

      Shows the forecast for a city. **Needs Node 22.**

      ```sh
      npx weather-cli Lisbon --days 3
      ```

      | Option | Default | Meaning |
      | --- | :---: | --- |
      | `--days` | 1 | Days to show |
      | `--units` | metric | `metric` or `imperial` |

      ## Before the release

      - [x] Cache the last answer
      - [ ] Handle cities with the same name
    note: 'The colons in the second table row centre that column. The word after the opening fence becomes a class name that syntax highlighters look for.'
  - title: HTML and a script link in the source
    input: |
      Press <kbd>Ctrl</kbd> + <kbd>S</kbd>, then <button onclick="save()">Save</button>.

      [Open the menu](javascript:openMenu())
    note: 'kbd is on the short list of tags that are kept. The button is shown as text, and the link loses its address because it would run a script.'
options:
  - name: HTML output
    description: Content only (default) gives the markup for the document. Full page adds the doctype, character set and a title taken from the first heading.
  - name: Embedded HTML
    description: Show as text (default) makes tags visible instead of active. Keep in HTML output copies them, and every link address, unchanged. The preview is the same for both.
errorReference:
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 2 MiB.'
  - code: INPUT_TOO_COMPLEX
    description: 'The document would have more than 1,000,000 elements.'
  - code: MARKDOWN_NESTING_LIMIT
    description: 'A warning: quotes, lists or emphasis are nested more than 50 levels deep. The text is kept, but deeper levels lose their formatting.'
faq:
  - question: Will my README look the same on GitHub?
    answer: 'The structure will be the same for ordinary text, lists, tables and code. Colours and fonts differ, and GitHub adds footnotes, alerts, emoji codes, diagrams and maths, which are shown here as plain text.'
  - question: Why do I see a box instead of my image?
    answer: 'Loading an image would tell its server that you opened the document, so the preview shows only the description. The HTML output contains the normal image tag.'
  - question: Can I put the HTML straight on my website?
    answer: 'With the default options, scripts, event attributes and script links from the Markdown do not become active. If you choose to keep the HTML, clean the result with a sanitizer before showing text from other people.'
  - question: Why did my line break disappear?
    answer: 'A single line break inside a paragraph counts as a space. End the line with two spaces or a backslash to force a break, or leave an empty line to start a paragraph.'
relatedGuideIds: [markdown-line-breaks]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
---

## Supported Markdown

| You write | You get |
| --- | --- |
| `# Title` to `###### Title` | Headings, levels 1 to 6 |
| `**bold**`, `*italic*`, `~~removed~~` | Bold, italic and strikethrough |
| `- item`, `1. item`, `- [x] done` | Bullets, numbers and task lists |
| `> quote` | Quotation |
| `` `code` `` and fenced blocks | Inline code and code blocks |
| `[text](https://example.com)` | Link that opens in a new tab |
| Rows with <code>&#124;</code> between the cells | Table |

These tags also work when they have no attributes: `br`, `kbd`, `sub`, `sup`, `mark`, `ins`, `del`, `small` and the basic bold and italic tags. HTML comments are left out.

## Markdown preview troubleshooting

**A heading shows its # signs.** Put a space after them: `#Title` is ordinary text, `# Title` is a heading.

**A table stays plain text.** The second row must consist of dashes and have as many cells as the first. For a pipe inside a cell, write `\|`.

**A list turned into a code block.** Lines indented by four spaces or more are code. Start top-level items at the left edge and indent nested ones to line up with the text above.

**The top of the file looks odd.** Front matter between `---` lines is not part of Markdown. It appears as a line and a heading, so remove it before copying the HTML.

**Links to other files do nothing.** Addresses such as `docs/setup.md` have no target here. They are dotted in the preview and unchanged in the HTML.

To see a finished HTML page with its own styles, use the [HTML Viewer](/html-viewer). To indent the markup, paste it into the [HTML Formatter](/html-formatter).

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `2 MiB` |
| Automatic processing | Up to `256 KiB`; above that, select **Update Preview** |
| Drawn preview | Up to 50,000 elements; the HTML has no such limit |

Your browser converts the text on your device, and the preview loads nothing from other servers. The text is not saved or put in the address bar. A link contacts its website only when you open it.
