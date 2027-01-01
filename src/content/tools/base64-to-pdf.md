---
headings:
  definition: "Why a PDF arrives as text"
  steps: "Decode to PDF"
  examples: "What you can paste"
  options: "Settings"
showExampleSizes: false
definition: "Programs often send a PDF inside JSON or an e-mail as Base64 text. This tool turns that text back into the file.\n\nIt checks that the result begins like a PDF, so you find out at once if the text holds something else."
steps:
  - "Paste the Base64 text."
  - "Check the pages shown, and the version and size."
  - "Download the PDF."
examples:
  - title: "The start of a PDF"
    input: "JVBERi0xLjcKJSVFT0Y="
    note: "A tiny sample. Real files are much longer."
  - title: "With a data prefix"
    input: "data:application/pdf;base64,JVBERi0xLjcKJSVFT0Y="
    note: "The prefix is removed for you."
errorReference:
  - code: B64PDF_EMPTY_INPUT
    description: "There is no text."
  - code: B64PDF_TOO_LARGE
    description: "The text is larger than 25 MB."
  - code: B64PDF_INVALID
    description: "The text is not complete Base64."
  - code: B64PDF_NOT_PDF
    description: "The decoded file is not a PDF."
faq:
  - question: "Is it safe to open the file?"
    answer: "Treat it like any file from the same source. This tool does not scan it."
  - question: "Why does Base64 of a PDF start with JVBERi?"
    answer: "That is how the first letters of every PDF, %PDF-, are written in Base64."
  - question: "Can it repair a cut-off file?"
    answer: "No. Copy the whole text."
relatedGuideIds: [base64-is-not-encryption]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Decoding troubleshooting

**The text is refused.** Copy it again from the source. Missing characters at the end are the usual cause.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The text is decoded in your browser and is not sent anywhere.
