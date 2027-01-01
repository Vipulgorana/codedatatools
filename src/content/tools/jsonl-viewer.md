---
headings:
  definition: "One record per line"
  steps: "View a JSONL file"
  examples: "What the table shows"
  options: "Settings"
showExampleSizes: false
definition: "Logs, exports and training data often come as JSON Lines: a complete JSON value on each line. A single broken line makes many tools give up. This viewer reads line by line, shows the good records as a table and names the lines that fail."
steps:
  - "Open a file or paste the lines."
  - "Scan the table, or type in the filter."
  - "Turn on Invalid lines only to see what to fix. Download as CSV saves the good records."
examples:
  - title: "Two log records"
    input: "{\"level\":\"info\",\"ms\":12}\n{\"level\":\"error\",\"ms\":870}"
    note: "Two columns, level and ms."
  - title: "One broken line"
    input: "{\"id\":1}\n{\"id\":2,}"
    note: "The second line is reported."
options:
  - name: "Invalid lines only"
    description: "Hides the records that parse."
  - name: "Filter"
    description: "Keeps lines that contain the text."
errorReference:
  - code: JSONL_EMPTY
    description: "There are no lines."
  - code: JSONL_TOO_LARGE
    description: "The text is larger than 50 MB or has more than 2,000,000 lines."
faq:
  - question: "What is NDJSON?"
    answer: "Another name for the same format."
  - question: "Which columns are shown?"
    answer: "The field names in the order they first appear, up to 50."
  - question: "Can I turn the file into CSV?"
    answer: "Yes. JSON to CSV accepts JSON Lines."
relatedGuideIds: [json-lines]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Table troubleshooting

**Every line is invalid.** The file is probably one indented JSON document. Open it in the JSON Viewer.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The file is read in your browser and is not sent anywhere. Up to `50 MB`.
