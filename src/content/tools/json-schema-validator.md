---
headings:
  definition: What does a schema check that a syntax check cannot?
  steps: How to validate JSON against a schema
  examples: Reading the report
showExampleSizes: false
definition: |-
  A JSON Schema describes what a document may contain: which properties are required, which type each value has, how long a text may be. A file can be correct JSON and still break those rules, for example with a price sent as text.

  Paste the schema on one side and the JSON on the other. The result lists every value that breaks a rule, with its path, its line and the rule in the schema. Drafts 4, 6, 7, 2019-09 and 2020-12 are supported.
steps:
  - Paste or upload the schema on the left and the JSON on the right.
  - Leave Version on Auto, or choose the version your own validator uses.
  - The errors are listed below while you edit either side. Above 1 MiB, select Validate.
  - Use the JSON line and Schema line buttons next to an error to jump to the value and to the rule.
examples:
  - title: A signup request with three mistakes
    input: '{"left":"{\n  \"type\": \"object\",\n  \"properties\": {\n    \"username\": { \"type\": \"string\", \"minLength\": 3 },\n    \"age\": { \"type\": \"integer\", \"minimum\": 18 }\n  },\n  \"required\": [\"username\", \"terms\"]\n}","right":"{\n  \"username\": \"al\",\n  \"age\": \"34\"\n}"}'
    note: 'All three are listed at once. The age looks right, but the quotes make it a string.'
  - title: A payment that fits none of the allowed forms
    input: '{"left":"{\n  \"oneOf\": [\n    { \"required\": [\"cardToken\"] },\n    { \"required\": [\"iban\", \"holder\"] }\n  ]\n}","right":"{ \"iban\": \"DE89370400440532013000\" }"}'
    note: 'For oneOf and anyOf, the report shows what is missing for each option. Look for the option you meant: here the second one only lacks the holder.'
options:
  - name: 'Version: Auto ($schema) (default)'
    description: 'Uses the version named in $schema. A schema that names none is read as 2020-12.'
  - name: 'Version: 2020-12 to Draft 4'
    description: 'Overrides $schema. The same schema can give different results, because keywords such as items, $ref and exclusiveMinimum changed their meaning.'
  - name: Check formats (on by default)
    description: 'Checks values against format, such as email, date-time, uuid or uri. Since 2019-09 the standard treats format as a note by default, and Ajv needs an extra package for it. Turn this off if your own validator does not check formats.'
  - name: Update as you type
    description: 'Checks again shortly after you stop typing. It pauses for large documents.'
errorReference:
  - code: SCHEMA_JSON_INVALID
    description: 'The schema is not valid JSON, so nothing was checked. The message gives the place.'
  - code: DATA_JSON_INVALID
    description: 'The document to check is not valid JSON. The message gives the place.'
  - code: SCHEMA_INVALID
    description: 'A keyword in the schema has a value it cannot have, such as an unknown type or a required list that is not a list.'
  - code: SCHEMA_PATTERN_INVALID
    description: 'A pattern is not a JavaScript regular expression. Python and PCRE syntax such as (?P<name>) or (?i) is a common cause.'
  - code: SCHEMA_REF_UNRESOLVED
    description: 'A $ref points to another file or to a place that does not exist in the schema.'
  - code: SCHEMA_REF_LOOP
    description: 'A $ref leads back to itself for the same value. Such a check would never end.'
  - code: SCHEMA_DRAFT_UNSUPPORTED
    description: 'The schema is written for draft 3. The oldest supported version is draft 4.'
  - code: SCHEMA_DRAFT_UNKNOWN
    description: 'Warning. $schema names an address that is not a JSON Schema version. The rules of 2020-12 are used, or those of the version you chose.'
  - code: SCHEMA_KEYWORD_UNKNOWN
    description: 'Warning. A keyword looks misspelled or belongs to another version. It is ignored.'
  - code: SCHEMA_REF_SIBLINGS
    description: 'Warning. Before 2019-09, keywords next to $ref have no effect.'
  - code: SCHEMA_FORMAT_UNKNOWN
    description: 'Warning. The format is not one this tool can check, so every value passes.'
  - code: SCHEMA_PATTERN_LENIENT
    description: 'Warning. A pattern has an escape that is not allowed in Unicode mode. It was read in the older JavaScript mode, where an unknown escape means the plain letter.'
  - code: SCHEMA_ERRORS_TRUNCATED
    description: 'Warning. The document has more errors than the 200 that are listed.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning. A name occurs twice in one object. Only the last value is checked.'
  - code: INPUT_TOO_DEEP
    description: 'The schema or the JSON is nested more than 200 levels deep.'
  - code: INPUT_TOO_COMPLEX
    description: 'One document has more than 1,000,000 values, or schema and data together are nested too deeply.'
  - code: INPUT_TOO_LARGE
    description: 'The two documents together are larger than 10 MiB and were not checked.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Syntax: something stands where a JSON value should be.'
  - code: JSON_UNEXPECTED_END
    description: 'Syntax: the text ends before the document is complete.'
  - code: JSON_TRAILING_COMMA
    description: 'Syntax: a comma after the last item or property.'
  - code: JSON_MISSING_COMMA
    description: 'Syntax: no comma between two items or properties.'
  - code: JSON_MISSING_COLON
    description: 'Syntax: no colon after a property name.'
  - code: JSON_EXPECTED_KEY
    description: 'Syntax: a property name without double quotes.'
  - code: JSON_INVALID_NUMBER
    description: 'Syntax: a number written in a way JSON does not allow, such as 007 or .5.'
  - code: JSON_INVALID_ESCAPE
    description: 'Syntax: a backslash followed by a character that cannot be escaped.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'Syntax: a real line break or tab inside a string.'
  - code: JSON_UNTERMINATED_STRING
    description: 'Syntax: a string without its closing quote.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'Syntax: a comment. Use $comment inside a schema instead.'
  - code: JSON_TRAILING_CONTENT
    description: 'Syntax: more text after the end of the document.'
faq:
  - question: Which version is my schema?
    answer: 'Look for $schema at the top. If there is none, look at the keywords: $defs and prefixItems point to the newer versions, definitions and dependencies to draft 7 or older. When in doubt, use the version that your validation library uses by default.'
  - question: Can it load schemas from other files or URLs?
    answer: 'No. Copy the other schema into $defs, or into definitions for draft 7 and older, and keep its $id. References to that $id then work without a download.'
  - question: Why do extra properties pass?
    answer: 'JSON Schema allows everything that it does not forbid. Add "additionalProperties": false to an object to refuse unknown properties. If the object combines schemas with allOf, use "unevaluatedProperties": false, which needs 2019-09 or later.'
  - question: Will my own code give the same result?
    answer: 'Usually, if it uses the same version. Differences mostly come from format, from regular expression features that vary by language, and from very large or precise numbers. Numbers are compared here without rounding, while many libraries round them first.'
  - question: Can it validate an OpenAPI file?
    answer: 'Not a whole OpenAPI file. You can paste a single schema from it. OpenAPI 3.1 uses JSON Schema 2020-12, while 3.0 has its own variant with keywords such as nullable, which are ignored here.'
relatedGuideIds:
  - fix-invalid-json
  - large-numbers-in-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
---

## Where it helps

- **An API rejects your request.** Paste the published schema and your body to see all the problems, not only the first one in the response.
- **You are writing a schema.** Test it with one document that should pass and one that should fail. A schema that accepts both has a gap.
- **A configuration file is ignored.** Tools that publish a schema for their settings often skip unknown names without a message. The check shows a misspelled one.

For rows from a spreadsheet, convert the file with [CSV to JSON](/csv-to-json) first. The result is a list, so the schema needs `"type": "array"` with the rules for one row under `items`.

If you have JSON but no schema yet, start with a draft from the [JSON Schema Generator](/json-schema-generator).

If you only need to know whether the text is JSON at all, the [JSON Validator](/json-validator) is enough.

## Troubleshooting a schema

**Everything passes.** A misspelled keyword does nothing, and the standard does not call it an error. With `{"minLenght": 3}` any text is accepted. A note below the result says `Did you mean "minLength"?`. Another cause is a missing `type`: `{"minimum": 5}` accepts the text `"abc"`, because `minimum` only applies to numbers.

**`"required" must be a list of property names`** You wrote `"required": true` inside a property. That was draft 3. List the names in the object that contains them: `"required": ["email"]`.

**`other files are not downloaded`** The schema refers to a second file. Copy that file into `$defs` with its `$id`.

**`In 2020-12, "items" takes one schema.`** The schema uses the older form for lists with fixed positions. Rename `items` to `prefixItems`, or choose the version it was written for.

**A rule next to `$ref` has no effect.** Before 2019-09, everything beside `$ref` is ignored. Wrap both in `allOf`, or move to a newer version.

**A pattern accepts too much.** `pattern` searches anywhere in the text. `[0-9]{4}` accepts `"abc12345"`. Write `^[0-9]{4}$` to match the whole value. The [Regex Tester](/regex-tester) shows which part of a value a pattern matches.

## What is not checked

- `contentEncoding` and `contentMediaType` are read as descriptions. The content of such strings is not decoded.
- The format `idn-hostname` and formats of your own are listed as not checked.
- Custom vocabularies have no effect, because they need code that a schema cannot contain.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` for both documents together |
| Updates as you type | Up to `1 MiB` |
| Nesting | `200` levels |
| Values per document | `1,000,000` |
| Listed errors | The first `200`, and up to `5` for each option of anyOf or oneOf |

Every check runs in a background thread and is stopped after `15 s`. Some patterns can take that long with certain texts, and so can schemas that combine many options.

Both documents are checked in your browser and neither is sent to our servers. No address in the schema is opened.
