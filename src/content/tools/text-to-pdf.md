---
headings:
  definition: "What the PDF looks like"
  steps: "Make a PDF"
  examples: "Text you can use"
  options: "Settings"
showExampleSizes: false
definition: "This tool lays plain text out on pages, wraps long lines and keeps your line breaks. The text in the PDF can be selected and searched.\n\nIt uses the fonts built into PDF, which cover English and most Western European letters."
steps:
  - "Type or paste the text, or open a text file."
  - "Choose paper, font and size."
  - "Download the PDF."
examples:
  - title: "A short letter"
    input: "Dear Sam,\n\nThe report is attached."
    note: "Empty lines stay."
  - title: "Accents and currency"
    input: "Total: 45 € for café crème"
    note: "These letters are included."
options:
  - name: "Paper"
    description: "A4 or US Letter."
  - name: "Font"
    description: "Helvetica, Times or Courier. Courier keeps columns lined up."
  - name: "Size"
    description: "From 9 to 16 points."
errorReference:
  - code: TEXTPDF_EMPTY_INPUT
    description: "There is no text."
  - code: TEXTPDF_TOO_LARGE
    description: "The text is longer than 500,000 characters."
  - code: TEXTPDF_UNSUPPORTED_CHARACTER
    description: "A character is outside the built-in fonts."
faq:
  - question: "Can I use Hindi, Chinese or Arabic?"
    answer: "Not here. Use Markdown to PDF, which prints with the fonts of your device."
  - question: "Are headings and bold supported?"
    answer: "No. For those, use Markdown to PDF."
  - question: "Where does the file go?"
    answer: "To your downloads folder."
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## How the page is laid out

| Setting | Value |
| --- | --- |
| Margins | 56 points, about 2 cm, on every side |
| Line spacing | 1.4 times the letter size |
| Long lines | Wrapped at a space |
| Tabs | Four spaces |

For code, logs or columns lined up with spaces, choose Courier, where every character is equally wide. For letters and notes, Helvetica or Times fit more words on a line.

## Character troubleshooting

**A character is refused.** Replace emoji and symbols outside Western European text, or use Markdown to PDF.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The PDF is made in your browser and nothing is sent anywhere.
