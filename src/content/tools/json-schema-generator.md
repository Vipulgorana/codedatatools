---
headings:
  definition: What can a generator learn from sample JSON?
  steps: How to generate a JSON Schema
  examples: A sample and the schema it gives
  options: Version, required names and samples
showExampleSizes: false
definition: |-
  It sees which names a document has, which type each value is, and which names are always there. JSON Schema Generator writes that down as a schema, so you start with a draft and not with an empty file.

  It cannot see rules. A sample does not say that an age is never negative or that a status has only three values. Read the result, correct it, and then use it.
steps:
  - Paste a typical document into Sample JSON, or upload a .json file. A sample with all optional parts gives the best result.
  - If you have several documents, put them in one list and turn on List holds samples.
  - The schema appears on the right. For a sample above 512 KiB, select Generate schema.
  - Read the warnings. They mark places where the sample was not enough, such as an empty list.
  - Add your own rules, then test the schema with documents that should pass and fail.
examples:
  - title: A product from an API
    input: |-
      {
        "id": 118,
        "name": "Desk lamp",
        "price": 39.5,
        "addedAt": "2026-03-09T08:15:00Z",
        "tags": ["office", "light"]
      }
    note: 'The id becomes an integer, the price a number, and addedAt gets the format date-time. All five names are required, because this one sample has them all.'
  - title: A list whose items differ
    input: |-
      [
        { "user": "mia", "phone": null },
        { "user": "tom", "phone": "+49 30 1234", "vip": true }
      ]
    note: 'Both items are merged. Only user and phone are in every item, so vip is optional. The phone can be text or null.'
options:
  - name: Version
    description: 2020-12 (default) or draft 7. The generated keywords are the same, only the $schema address changes. Choose the one that your validator supports.
  - name: Mark names as required
    description: On by default. A name is required when every sample of that object has it.
  - name: Detect formats
    description: On by default. Adds date-time, date, email, uuid, ipv4 or uri when every text in that place has the format.
  - name: Refuse unknown names
    description: Off by default. Adds additionalProperties false to every object, so that names missing from the sample are errors.
  - name: List holds samples
    description: Off by default. Each item of the outer list is one sample, and the schema describes one item instead of the list.
errorReference:
  - code: SCHEMA_GEN_ONLY_NULL
    description: 'Warning. A value is always null in the sample, so its real type is unknown.'
  - code: SCHEMA_GEN_EMPTY_LIST
    description: 'Warning. A list has no items, so the schema says nothing about them.'
  - code: SCHEMA_GEN_MIXED_TYPES
    description: 'Warning. The same place holds values of different types. This can be intended, or a mistake in the data.'
  - code: SCHEMA_GEN_NO_SAMPLES
    description: 'List holds samples is on, but the document is not a list or the list is empty.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning. An object repeats a name. The schema describes the last value.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'There is a character where a value should start, such as a single quote.'
  - code: JSON_UNEXPECTED_END
    description: 'The sample stops too early. A closing bracket or brace may be missing.'
  - code: JSON_TRAILING_COMMA
    description: 'There is a comma before a closing bracket or brace.'
  - code: JSON_MISSING_COMMA
    description: 'Two items or names follow each other without a comma.'
  - code: JSON_MISSING_COLON
    description: 'A name has no colon after it.'
  - code: JSON_EXPECTED_KEY
    description: 'A name is not in double quotes. JavaScript objects often cause this.'
  - code: JSON_INVALID_NUMBER
    description: 'A number has a form that JSON does not know, such as +1 or 01.'
  - code: JSON_INVALID_ESCAPE
    description: 'A backslash is followed by the wrong character.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'A text contains a real line break or tab.'
  - code: JSON_UNTERMINATED_STRING
    description: 'A text has no closing quote.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'The sample contains a comment. Remove it first.'
  - code: JSON_TRAILING_CONTENT
    description: 'There is more after the document. Put several documents in one list.'
  - code: INPUT_INVALID_UNICODE
    description: 'A character is damaged, usually because the text was cut in the middle.'
  - code: INPUT_TOO_DEEP
    description: 'The sample is nested more than 90 levels deep.'
  - code: INPUT_TOO_COMPLEX
    description: 'The sample has more than 500,000 values.'
  - code: INPUT_TOO_LARGE
    description: 'The sample is larger than 5 MiB. A few typical documents are enough.'
  - code: OUTPUT_TOO_LARGE
    description: 'The schema would be larger than 10 MiB.'
faq:
  - question: Is the generated schema ready to use?
    answer: 'Treat it as a draft. It accepts the sample, but it may be too strict for names that are sometimes missing and too loose for values that must follow a rule. Check required first.'
  - question: Why is a field an integer when it can have decimals?
    answer: 'The sample had only whole numbers there. Change integer to number, or add a sample with a decimal value.'
  - question: Can it detect a fixed list of values?
    answer: 'No. Three different texts in a sample could be the full list or three of a thousand. Add enum yourself, for example "enum": ["open", "paid", "sent"].'
  - question: Does the format keyword reject wrong values?
    answer: 'Not in every validator. Since 2019-09 a format is only a description unless the validator is set to check it. Add a pattern if a value must be refused everywhere.'
relatedGuideIds:
  - fix-invalid-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
---

## What to change in the draft

| In the draft | Ask yourself | Possible change |
| --- | --- | --- |
| `required` | Is this name really always there? | Remove it from the list |
| `"type": "null"` | What is the type when there is a value? | `"type": ["string", "null"]` |
| `"type": "integer"` | Is there a lowest or highest value? | Add `minimum` or `maximum` |
| `"type": "string"` | Can it be empty? | Add `minLength` |
| `properties` with IDs as names | Is this a lookup table? | Use `additionalProperties` with one schema |

Then test it in the [JSON Schema Validator](/json-schema-validator). Try one document that should pass and one that should fail. If you need types for your code instead, use [JSON to TypeScript](/json-to-typescript).

## Schema troubleshooting

**The schema is very long.** Objects that use IDs or dates as names get one entry for each of them. Shorten that object to one entry before you generate, and replace `properties` with `additionalProperties` afterwards.

**The same object appears several times.** Each place gets its own description. Move the repeated part to `$defs` and point to it with `$ref`.

**A type has two entries, such as `["string", "integer"]`.** The sample mixes them. If one is a mistake, correct the data and generate again.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Updates as you type | `512 KiB` |
| Nesting | `90` levels |
| Values | `500,000` |

The nesting limit keeps the schema within the 200 levels that the validator on this site reads.

The schema is made in your browser. Your sample is not sent to our servers.
