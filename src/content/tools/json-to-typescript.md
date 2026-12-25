---
headings:
  definition: What can a JSON sample tell TypeScript?
  steps: How to generate types from JSON
  examples: Samples and the types they produce
  options: Output options
showExampleSizes: false
definition: |-
  JSON to TypeScript reads a sample document and writes the matching type declarations, one for each nested object. It saves typing out an API response by hand.

  The result describes your sample, not the API. A field that happens to be filled in today gets no null, so compare the types with the documentation before you rely on them.
steps:
  - Paste a representative response into Input JSON. Include more than one item in each list.
  - Name the main type under Root type, such as OrderResponse, and choose interface or type.
  - The types appear on the right. For a sample above 512 KiB, select Generate TypeScript.
  - Copy the code or download it as a .ts file.
examples:
  - title: A list with fields that differ
    input: '{"first-name":"Ada","orders":[{"id":1,"total":9.5,"coupon":null},{"id":2,"total":12,"gift":true,"coupon":"SPRING"}],"tags":[]}'
    note: 'gift is optional because only one order has it, and coupon is null or string. The empty tags array gives unknown[], and first-name needs quotes.'
  - title: A key that would shadow a built-in type
    input: '{"date":{"year":2026},"owner":{"id":7},"editor":{"id":9}}'
    note: 'The nested date object is named DateType so that it does not hide Date. owner and editor get separate interfaces although their shape is the same.'
options:
  - name: Root type
    description: The name of the main type, Root by default. Nested types are named after their keys.
  - name: Output syntax
    description: interface (default) or type alias.
  - name: Add readonly modifiers
    description: Marks each property and array as readonly, which suits data that your code should not change.
  - name: Unions for repeated words
    description: Off by default. A string in a list becomes a union such as "open" | "closed" when it has 2 to 10 different values in at least 4 samples, and each value appears twice on average.
errorReference:
  - code: TS_PRECISION_LOSS_WARNING
    description: 'Info. The sample has a whole number above 9007199254740991. The type is number, but JSON.parse rounds such a value. Ask the API for a string if you need every digit.'
  - code: JSON_LINES
    description: 'Notice. The input has one JSON value per line. The records are read as one array, so the types describe all of them.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning. A key repeats in one object. Its type allows both values.'
  - code: OUTPUT_TOO_LARGE
    description: 'The result would be larger than 10 MiB.'
  - code: INPUT_TOO_COMPLEX
    description: 'The input has more than 200,000 values.'
  - code: INPUT_TOO_DEEP
    description: 'The input is nested more than 500 levels deep.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 5 MiB.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'There is a character where a value should start, or a special space outside a string.'
  - code: JSON_UNEXPECTED_END
    description: 'The text ends before the JSON is complete.'
  - code: JSON_TRAILING_COMMA
    description: 'There is a comma right before } or ].'
  - code: JSON_MISSING_COMMA
    description: 'A comma is missing between two items or entries.'
  - code: JSON_MISSING_COLON
    description: 'A colon is missing between a key and its value.'
  - code: JSON_EXPECTED_KEY
    description: 'A key has no double quotes around it.'
  - code: JSON_INVALID_NUMBER
    description: 'This is not a valid JSON number.'
  - code: JSON_INVALID_ESCAPE
    description: 'A backslash is followed by a character that JSON does not allow there.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'A string contains a real line break or tab. Write \n or \t instead.'
  - code: JSON_UNTERMINATED_STRING
    description: 'A string has no closing quote.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'JSON has no comments. Remove them.'
  - code: JSON_TRAILING_CONTENT
    description: 'There is more text after the end of the JSON value.'
faq:
  - question: Does it check my data at run time?
    answer: 'No. TypeScript types are removed when the code is compiled. If the server can send something else, validate the response in your code as well.'
  - question: Why is an ID typed as number when it is too large for one?
    answer: 'The JSON value is a number, so the type says number. JSON.parse rounds integers beyond 9007199254740991, and the tool warns you when the sample holds one. Ask for the ID as a string if you can.'
  - question: Will it make enums from repeated words?
    answer: 'Not enums, but unions if you turn on Unions for repeated words. It only knows the words in your sample, so add the values that the API can also send.'
  - question: Should I paste a full response or a small one?
    answer: 'A small one that still shows the variations: two or three list items, including one with a missing field and one with null.'
relatedGuideIds:
  - large-numbers-in-json
  - fix-invalid-json
  - naming-styles
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Before you commit the types

- Add `| null` to fields that the API documents as nullable.
- Replace `unknown[]` with the item type.
- Where keys are data, such as dates, replace the many similar interfaces with a `Record`.

<pre tabindex="0"><code>type DailyTotals = Record&lt;string, { count: number }&gt;;</code></pre>

## Type generation troubleshooting

**A field is typed only as `null`.** The sample never had a value there. Add an item that does, for example `[{"a":null},{"a":1}]`, which gives `null | number`.

**A field should be optional but has no `?`.** The generator can only see that a key is missing by comparing objects in the same list.

**The sample is rejected.** The input must be strict JSON. Comments and trailing commas are reported with a line and column, and [JSON Repair](/json-repair) can remove them.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Values in the document | `200,000` |
| Nesting | `500` levels |
| Generated code | `10 MiB` |

The types are built by code running in your browser, and your sample is not sent to our servers. Real responses often contain customer data, so trim the sample to what the types need.
