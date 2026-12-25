---
headings:
  definition: "Diagrams written as text"
  steps: "Draw a Mermaid diagram"
  examples: "Kinds of diagram"
  options: "Settings"
showExampleSizes: false
definition: "Mermaid turns a few lines of text into a diagram, so it can be kept in a repository and changed like code. This editor draws it while you type and saves the picture for slides or documents."
steps:
  - "Type or paste Mermaid text, or pick an example."
  - "Fix anything the error message points to."
  - "Download the PNG or SVG."
examples:
  - title: "A small flowchart"
    input: "flowchart LR\n  Idea --> Draft --> Publish"
    note: "Three boxes from left to right."
  - title: "A conversation"
    input: "sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi"
    note: "Messages between two parts."
options:
  - name: "Theme"
    description: "Default, black and white or dark."
  - name: "Example"
    description: "Fills the text with a working diagram."
errorReference:
  - code: MERMAID_EMPTY
    description: "There is no text."
  - code: MERMAID_TOO_LARGE
    description: "The text is longer than 20,000 characters."
faq:
  - question: "Is my diagram uploaded?"
    answer: "No. It is drawn in your browser."
  - question: "Does GitHub show the same picture?"
    answer: "GitHub draws Mermaid too, but its version and theme may differ."
  - question: "Can I use HTML in labels?"
    answer: "No. Labels are drawn as plain text so that the image can be saved."
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Syntax troubleshooting

**Parse error on a line.** Check arrows and brackets. Put labels that contain brackets or quotes inside double quotes.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The diagram is made on your device and is not sent anywhere. It uses the open source library Mermaid.
