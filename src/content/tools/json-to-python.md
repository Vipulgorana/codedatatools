---
headings:
  definition: 'Typed models for a JSON response'
  steps: 'Make Python classes from JSON'
  examples: 'Two samples'
  options: 'Settings for Python'
showExampleSizes: false
definition: |-
  json.loads gives you dictionaries, and a typing mistake in a key only shows up when the program runs. With classes, the editor knows the fields. This page writes them from a sample.

  Pydantic models also check the data while loading it. Dataclasses and TypedDicts need no package.
steps:
  - 'Paste the JSON.'
  - 'Choose Pydantic, dataclasses or TypedDict.'
  - 'Type a name for the main class.'
  - 'Copy the code or download models.py.'
examples:
  - title: 'A list of library loans'
    input: |-
      [
        { "loan_id": 17, "title": "Dune", "due": "2025-09-01T00:00:00Z", "fines": [] },
        { "loan_id": 18, "title": "Emma", "due": null, "fines": [0.5, 1.25] }
      ]
    note: 'The document is a list, so a comment says list[Root]. due can be null, which gives datetime | None.'
  - title: 'A key that is a Python word'
    input: '{ "from": "Oslo", "to": "Bergen", "legs": [{ "from": "Oslo", "km": 210 }] }'
    note: 'from is reserved in Python. The field is from_, and an alias keeps the JSON name.'
options:
  - name: 'Class name'
    description: 'The class for the whole document.'
  - name: 'Written as'
    description: 'Pydantic models for version 2, dataclasses, or TypedDict.'
  - name: 'Read dates'
    description: 'On by default, for Pydantic only. json.loads doesn''t make dates, so the other two keep str.'
errorReference:
  - code: TYPES_NO_OBJECT
    description: 'The document holds no object with named fields, so there is no class to write.'
  - code: TYPES_MIXED
    description: 'Warning. One field has values of different types. The message lists the places.'
  - code: TYPES_ONLY_NULL
    description: 'Info. A field is null everywhere in the sample, so its type is unknown.'
  - code: JSON_LINES
    description: 'Notice. There is one JSON value per line, and the lines are read as one list.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning. A name repeats in one object. The last value counts.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'A character stands where JSON doesn''t allow it.'
  - code: JSON_UNEXPECTED_END
    description: 'The JSON stops too early, often because the paste was cut off.'
  - code: JSON_TRAILING_COMMA
    description: 'A comma stands before a closing bracket.'
  - code: JSON_MISSING_COMMA
    description: 'A comma between two items is missing.'
  - code: JSON_MISSING_COLON
    description: 'A colon after a name is missing.'
  - code: JSON_EXPECTED_KEY
    description: 'Names need double quotes.'
  - code: JSON_INVALID_NUMBER
    description: 'A number is not written as JSON allows, such as 007 or .5.'
  - code: JSON_INVALID_ESCAPE
    description: 'A backslash is followed by a wrong character.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'A text contains a raw line break or tab.'
  - code: JSON_UNTERMINATED_STRING
    description: 'A text has no closing quote.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'JSON has no comments.'
  - code: JSON_TRAILING_CONTENT
    description: 'More text follows after the end of the document.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character pair.'
  - code: INPUT_TOO_DEEP
    description: 'The document has more than 500 levels.'
  - code: INPUT_TOO_COMPLEX
    description: 'The document has more than 300,000 values.'
faq:
  - question: 'Which one should I pick?'
    answer: 'Pydantic if the data comes from outside and could be wrong. TypedDict if you want to keep working with dictionaries and only need hints. Dataclasses for your own data, when you build the objects yourself.'
  - question: 'Which Python version do I need?'
    answer: '3.10 or newer for str | None and for dataclasses with kw_only. TypedDict with NotRequired needs 3.11.'
  - question: 'How do I turn a dictionary into a dataclass?'
    answer: 'Root(**data) works for flat data. Nested objects stay dictionaries that way, so use Pydantic, or a package such as dacite.'
  - question: 'Does it work with Pydantic 1?'
    answer: 'Mostly. The classes are the same, but version 1 loads with Root.parse_raw(text) and not with model_validate_json.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Loading the JSON

<pre tabindex="0"><code>loan = Root.model_validate_json(text)

# When the document is a list
loans = TypeAdapter(list[Root]).validate_json(text)</code></pre>

To create an object yourself with the Python name of an aliased field, add `model_config = ConfigDict(populate_by_name=True)`.

## Python troubleshooting

**"Field required".** The response lacks a field that every item in your sample had. Add ` | None = None` to it, or paste that response too.

**"unsupported operand type(s) for |".** Your Python is older than 3.10. Write `Optional[str]` instead of `str | None`.

**"X is not defined" in a class.** Python reads the file from top to bottom, so the inner classes come first. Keep the order when you copy.

**The sample is a Python dictionary, not JSON.** Single quotes, True and None are not JSON. Run it through [JSON Repair](/json-repair) first.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

The sample is not sent to our servers. The Pydantic models were tested by loading a document and writing it again, which gave the same JSON, and the other two kinds by importing them in Python.
