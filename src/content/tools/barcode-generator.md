---
headings:
  definition: "Which barcode to choose"
  steps: "Make a barcode"
  examples: "Two product numbers"
  options: "Settings"
showExampleSizes: false
definition: "A barcode writes letters or digits as bars that a scanner reads. EAN and UPC carry product numbers in shops. Code 128 and Code 39 carry your own text, such as order or part numbers.\n\nThis tool draws the bars. It does not give you a product number: shops need numbers issued by GS1."
steps:
  - "Choose the barcode type."
  - "Type the content."
  - "Download the PNG or the SVG, then test it with a scanner before printing many."
examples:
  - title: "A product number without its check digit"
    input: "400638133393"
    note: "Code 128 takes it as plain text. As EAN-13 the tool adds the check digit."
  - title: "An order number"
    input: "ORDER-2026-0042"
    note: "Code 128 holds letters, digits and signs."
options:
  - name: "Barcode type"
    description: "Code 128, EAN-13, EAN-8, UPC-A or Code 39."
  - name: "Content"
    description: "The text or digits to encode."
errorReference:
  - code: BARCODE_EMPTY_INPUT
    description: "There is nothing to encode."
  - code: BARCODE_INVALID_CHARACTER
    description: "The chosen type cannot hold a character."
  - code: BARCODE_INVALID_LENGTH
    description: "The content is too long, or has the wrong number of digits."
  - code: BARCODE_CHECK_DIGIT
    description: "The last digit does not match the others."
faq:
  - question: "What is a check digit?"
    answer: "A last digit worked out from the others, so that a scanner notices a wrong reading."
  - question: "Should I print the PNG or the SVG?"
    answer: "Use SVG for print if your program accepts it, because it stays sharp at any size."
  - question: "Can I use it in a shop?"
    answer: "Only with a number you are entitled to use, and after a print test."
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Scanning troubleshooting

**The scanner does not react.** Keep the white margin on both sides, print black on white, and do not shrink the bars too far.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The barcode is drawn in your browser and nothing is sent anywhere.
