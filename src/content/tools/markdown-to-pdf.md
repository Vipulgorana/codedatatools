---
headings:
  definition: "How the PDF is made"
  steps: "Save Markdown as PDF"
  examples: "What is printed"
  options: "Settings"
showExampleSizes: false
definition: "The tool draws your Markdown as a formatted page and hands it to the print function of your browser, where you save it as a PDF. Text stays selectable, and any script your device can show will print."
steps:
  - "Paste your Markdown or open a .md file."
  - "Check the preview and choose A4 or US Letter."
  - "Select Save as PDF, then choose Save as PDF as the printer."
examples:
  - title: "Headings and a list"
    input: "# Plan\n\n- One\n- Two"
    note: "Headings and lists are formatted."
  - title: "A table"
    input: "| A | B |\n| - | - |\n| 1 | 2 |"
    note: "Tables follow the GitHub style."
errorReference:
  - code: INPUT_TOO_LARGE
    description: "The text is larger than 2 MB."
  - code: INPUT_TOO_COMPLEX
    description: "The document has too many parts to draw."
  - code: MARKDOWN_NESTING_LIMIT
    description: "Very deep nesting is shown without formatting."
faq:
  - question: "Why does a print window open?"
    answer: "The browser itself makes the PDF, which keeps your fonts and script intact."
  - question: "Are images included?"
    answer: "No. Images are named but not loaded, so nothing is fetched."
  - question: "Is HTML in my text run?"
    answer: "No. It is shown as text."
relatedGuideIds: [markdown-line-breaks]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Settings in the print window

The page is made by your browser, so its print window decides how the PDF looks:

- **Destination or printer:** choose Save as PDF.
- **Paper size:** A4 or Letter, whichever your reader uses.
- **Headers and footers:** turn them off to remove the date and address.
- **Scale:** lower it if a wide table or a long line of code is cut off.

The preview is printed with black text on white, so colored text does not carry into the file.

## This tool or Text to PDF

Use this page when you want headings, lists and tables, or a script such as Hindi or Arabic. Use [Text to PDF](/text-to-pdf) when you have plain text and want the file at once, without the print window.

## Printing troubleshooting

**The PDF has a date or address at the edges.** Turn off headers and footers in the print window.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The Markdown is read in your browser and is not sent anywhere.
