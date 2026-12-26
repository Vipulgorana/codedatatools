---
headings:
  definition: "Records that look real and are not"
  steps: "How to make mock data"
  examples: "One record, many records"
showExampleSizes: false
definition: "Paste one example record and get as many made-up records as you need, with the same names and types.\n\nThe field names steer the values: an email field gets an address at example.com, a city field gets a city. All of it is invented."
steps:
  - "Paste a JSON object, or a list with one or more items."
  - "Set the number of records."
  - "Change the seed for different values."
  - "Copy or download the list."
examples:
  - title: "A customer"
    input: "{\n  \"id\": 1,\n  \"name\": \"Sam\",\n  \"email\": \"sam@example.com\",\n  \"city\": \"Austin\",\n  \"active\": true,\n  \"joined\": \"2025-01-31T09:00:00Z\"\n}"
    note: "The same seed gives the same list again, which helps tests."
    settings:
      count: "3"
options:
  - name: "Records"
    description: "From 1 to 5,000."
  - name: "Seed"
    description: "The same seed and sample give the same records."
errorReference:
  - code: JSON_UNEXPECTED_CHARACTER
    description: "A character stands where JSON doesn't allow it."
  - code: JSON_UNEXPECTED_END
    description: "The JSON stops too early, often because the paste was cut off."
  - code: JSON_TRAILING_COMMA
    description: "A comma stands before a closing bracket."
  - code: JSON_MISSING_COMMA
    description: "A comma between two items is missing."
  - code: JSON_MISSING_COLON
    description: "A colon after a name is missing."
  - code: JSON_EXPECTED_KEY
    description: "Names need double quotes."
  - code: JSON_INVALID_NUMBER
    description: "A number is not written as JSON allows, such as 007 or .5."
  - code: JSON_INVALID_ESCAPE
    description: "A backslash is followed by a wrong character."
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: "A text contains a raw line break or tab."
  - code: JSON_UNTERMINATED_STRING
    description: "A text has no closing quote."
  - code: JSON_COMMENT_NOT_ALLOWED
    description: "JSON has no comments."
  - code: JSON_TRAILING_CONTENT
    description: "More text follows after the end of the document."
  - code: JSON_LINES
    description: "Notice. There is one JSON value per line, and the lines are read as one list."
  - code: JSON_DUPLICATE_KEY
    description: "Warning. A name repeats in one object. The last value counts."
  - code: INPUT_INVALID_UNICODE
    description: "The text contains half of a character pair."
  - code: INPUT_TOO_DEEP
    description: "The document is nested too deeply."
  - code: INPUT_TOO_COMPLEX
    description: "The document has too many values."
  - code: TYPES_NO_OBJECT
    description: "The document holds no object with named fields."
  - code: TYPES_MIXED
    description: "Warning. One field has values of different types. The message lists the places."
  - code: TYPES_ONLY_NULL
    description: "Info. A field is null everywhere in the sample, so its type is unknown."
  - code: MOCK_BAD_COUNT
    description: "Ask for 1 to 5,000 records, at most 5 MB of output."
faq:
  - question: "Is any of this about real people?"
    answer: "No. Names come from a short list and addresses end in example.com, which is reserved for examples."
  - question: "Can I use it for load tests?"
    answer: "Yes, up to 5,000 records at a time."
  - question: "Why is a value sometimes null?"
    answer: "A field that was null in your sample stays nullable."
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## Mock data troubleshooting by field name

| Name contains | Value |
| --- | --- |
| email | an address at example.com |
| name, first, last | a made-up name |
| city, country | a city or country |
| id | a number or code that counts up |
| url | a link at example.com |
| date, or a date in the sample | a date |

Other texts are two plain words.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `1 MiB` |

Everything happens in your browser. Nothing you paste or drop is sent to our servers.
