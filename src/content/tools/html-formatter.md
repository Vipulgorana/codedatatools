---
definition: Format and indent HTML5 documents and markup snippets locally in your browser without executing HTML or sending code to any server. HTML Formatter applies clean block indentation (2 spaces, 4 spaces, or tabs), wraps long multi-attribute tags, respects void elements, and preserves <pre>, <textarea>, <script>, and <style> contents verbatim. Output is always displayed as inert text.
steps:
  - Paste HTML markup into Input HTML, upload an .html file, or click Sample.
  - Choose 2 spaces (default), 4 spaces, or Tab indentation from the toolbar, and adjust Attribute wrap width in Options.
  - Click Format HTML or press Ctrl/⌘+Enter (or enable Auto-process on input up to 512 KiB).
  - Review any structure warnings, then copy or download the inert formatted markup.
examples:
  - title: Beautify compact HTML5 document structure
    input: '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Demo</title></head><body><main><h1>Hello</h1><p>Read <strong>more</strong> today.</p></main></body></html>'
    note: Indents block structure cleanly while preserving inline spacing around phrasing elements.
  - title: Preserve preformatted <pre> and <textarea> content verbatim
    input: |
      <div><pre>  line 1
          indented</pre><script>const ok = true;</script></div>
    note: Whitespace inside <pre>, <textarea>, <script>, and <style> elements is never stripped or re-indented.
options:
  - name: Indent (2 spaces / 4 spaces / Tab)
    description: Controls indentation depth for container elements. Defaults to 2 spaces.
  - name: Attribute wrap width (80 / 100 / 120 / Single line)
    description: Wraps multi-attribute opening tags across lines when they exceed the target width. Select Single line to keep opening tags unwrapped.
errorReference:
  - code: HTML_EMPTY_INPUT
    description: 'Input is empty or contains whitespace only.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB HTML Formatter limit.'
  - code: INPUT_TOO_DEEP
    description: 'Element nesting exceeds the 1,000-level limit.'
  - code: INPUT_TOO_COMPLEX
    description: 'Node count exceeds 500,000 nodes.'
  - code: OUTPUT_TOO_LARGE
    description: 'Formatted output would exceed the 20 MiB output cap.'
  - code: HTML_UNCLOSED_COMMENT
    description: 'Warning: an HTML comment is missing its closing "-->".'
  - code: HTML_UNCLOSED_RAW_ELEMENT
    description: 'Warning: <pre>, <textarea>, <script>, or <style> is missing its closing tag.'
  - code: HTML_UNCLOSED_TAG
    description: 'Warning: an open element was never explicitly closed.'
  - code: HTML_UNEXPECTED_CLOSING_TAG
    description: 'Warning: a closing tag has no matching open element.'
faq:
  - question: Can formatting HTML change whitespace-sensitive layout?
    answer: Yes, reformatting markup around inline elements or elements styled with CSS white-space rules can alter rendered spacing. HTML Formatter avoids inserting spaces between adjacent inline elements (such as <span>a</span><span>b</span>) and preserves <pre>, <textarea>, <script>, and <style> blocks verbatim, though you should always inspect inline formatting changes.
  - question: Is formatted HTML executed or rendered in a preview frame?
    answer: Never. Input HTML is an editable text editor and Formatted HTML is a read-only one. Both show markup as plain text, without iframes, DOMParser, or script execution.
  - question: Is running HTML Formatter twice deterministic?
    answer: Yes. Once formatted under a given indent and wrap width, running Format HTML again produces identical output.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Beautifying minified HTML exports, email templates, and SVG-heavy markup snippets for inspection.
- Auditing unclosed comments or mismatched closing tags cleanly offline.

## Common errors and troubleshooting

- **Unclosed element (`HTML_UNCLOSED_TAG`):** The formatter keeps your markup and does not add the missing tag. Add it at the reported position if the element should end earlier.
- **Unexpected closing tag (`HTML_UNEXPECTED_CLOSING_TAG`):** No matching element is open at that point, usually because tags were closed in the wrong order.

## Limits and resource protection

- Runs locally in browser memory (Web Worker above `128 KiB`, `30 s` timeout, `10 MiB` input limit, `1,000`-level nesting cap, `500,000`-node cap, `20 MiB` output cap).
