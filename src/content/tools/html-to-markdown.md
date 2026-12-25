---
headings:
  definition: 'Moving text out of web pages'
  steps: 'Convert HTML to Markdown'
  examples: 'A short page and a price table'
  options: 'Links, bullets and images'
showExampleSizes: false
definition: |-
  Copying a page into a readme brings tags you do not want. This keeps the structure, meaning headings, lists, links, tables and code, and drops scripts, styles and layout wrappers.
steps:
  - 'Paste the HTML or drop an .html file.'
  - 'Set how links and bullets are written.'
  - 'Copy the Markdown or download it.'
examples:
  - title: 'An opening hours notice'
    input: |-
      <h2>Opening hours</h2>
      <p>We are open <strong>every day</strong> except <a href="/holidays">holidays</a>.</p>
      <ul><li>Mon to Fri: 9 to 18</li><li>Sat: 10 to 14</li></ul>
    note: 'Set the page address to turn /holidays into a full link.'
  - title: 'A table with a script behind it'
    input: |-
      <table><tr><th>Size</th><th>Price</th></tr><tr><td>Small</td><td>4 €</td></tr></table>
      <script>track()</script>
    note: 'The script is left out.'
options:
  - name: 'Links'
    description: 'In the text, collected at the end, or removed.'
  - name: 'Bullets'
    description: 'Dash, star or plus.'
  - name: 'Page address'
    description: 'Completes relative links. The page is not opened.'
  - name: 'Images'
    description: 'Off keeps only the descriptions.'
errorReference:
  - code: HTML_EMPTY_INPUT
    description: 'There is no HTML.'
  - code: HTML_NO_TEXT
    description: 'The HTML holds no text.'
  - code: HTML_TABLE_SIMPLIFIED
    description: 'Warning. A table used merged cells or lists, which Markdown cannot show.'
  - code: HTML_DROPPED
    description: 'Info. Frames, video or drawings were left out.'
  - code: INPUT_TOO_LARGE
    description: 'The HTML is larger than 5 MiB.'
  - code: INPUT_TOO_COMPLEX
    description: 'The HTML has too many parts or is nested too deeply.'
faq:
  - question: 'Can it fetch a page from an address?'
    answer: 'No. Paste the source. In a browser you can copy it from View Source.'
  - question: 'Does it work with text from Google Docs?'
    answer: 'Yes. Its bold and italic styles are read, and its outer wrapper is not treated as bold.'
  - question: 'Is every page converted cleanly?'
    answer: 'Menus and footers come along as text. Paste only the part you need for a tidy result.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Getting only the article

In the developer tools of your browser, right-click the article element and copy its outer HTML.

## Conversion troubleshooting

**A layout table became a Markdown table.** A table with several columns is treated as data. Paste the content of its cells instead.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

The HTML is read in your browser. Its scripts are never run and nothing is loaded from the addresses in it.
