---
headings:
  definition: "Reading a code from a picture"
  steps: "Scan a QR code"
  examples: "What a code can hold"
  options: "Settings"
showExampleSizes: false
definition: "This tool reads a QR code that is already in a picture, such as a screenshot or a photo. It shows the text and opens nothing, so you can check an address first.\n\nIt does not use your camera. Take a photo, then choose it here."
steps:
  - "Choose, drop or paste the picture."
  - "Read the kind and the text."
  - "Copy the text."
examples:
  - title: "A web address"
    input: "https://example.org/opening-hours"
    note: "The site name is shown on its own line."
  - title: "A Wi-Fi code"
    input: "WIFI:T:WPA;S:Cafe;P:secret123;;"
    note: "The network name and password are listed."
errorReference:
  - code: QRREAD_EMPTY_INPUT
    description: "The code holds no text."
faq:
  - question: "Is the picture uploaded?"
    answer: "No. It is read in your browser."
  - question: "Is a scanned address safe?"
    answer: "The tool cannot tell. Look at the site name before you visit it."
  - question: "Can it read barcodes on products?"
    answer: "No, only QR codes."
relatedGuideIds: [qr-code-logo-size]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Scanning troubleshooting

**No code is found.** Crop the picture close to the code, and make sure all three corner squares are visible and sharp.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The picture is read in your browser and is not sent anywhere. The reader is the open source library jsQR.
