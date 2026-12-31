---
headings:
  definition: "Structs that serde can read"
  steps: "Make Rust structs from JSON"
  examples: "A sample and its structs"
showExampleSizes: false
definition: "Serde reads JSON into Rust structs, one field per name. This page writes those structs from a sample response, with Serialize and Deserialize derived.\n\nNames become snake_case. When that differs from the JSON, a rename attribute keeps the match."
steps:
  - "Paste the JSON response."
  - "Name the main struct, for example Forecast."
  - "Copy the code, or download types.rs."
  - "Add serde with the derive feature, and serde_json, to your Cargo.toml."
examples:
  - title: "An order"
    input: "{\n  \"orderId\": 1042,\n  \"paid\": true,\n  \"items\": [\n    { \"name\": \"Tea\", \"qty\": 2 },\n    { \"name\": \"Mug\", \"qty\": 1, \"note\": \"gift\" }\n  ]\n}"
    note: "orderId becomes order_id with a rename. note is missing from one item, so it is an Option."
options:
  - name: "Struct name"
    description: "The struct for the whole document. The others are named after their keys."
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
faq:
  - question: "Which crates do I need?"
    answer: "serde with the derive feature, and serde_json to parse the text."
  - question: "Why is a field serde_json::Value?"
    answer: "The sample holds different types there, only null, or a number too large for 64 bits."
  - question: "Are dates converted?"
    answer: "No. A date stays a String, so that the code needs no date crate."
relatedGuideIds: [large-numbers-in-json]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## Reading the JSON

<pre tabindex="0"><code>let order: Order = serde_json::from_str(&amp;body)?;</code></pre>

## Rust troubleshooting

**missing field.** A real response lacks a field that every sample item had. Make it an `Option` and add `#[serde(default)]`.

**invalid type.** The API sends a number as a text in some cases. Change the field to `serde_json::Value`, or add a sample that shows both forms.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `25 MB` |

Everything happens in your browser. Nothing you paste or drop is sent to our servers.
