---
headings:
  definition: 'When JSON becomes a config file'
  steps: 'Convert JSON to TOML'
  examples: 'Two conversions'
  options: 'Settings'
showExampleSizes: false
definition: |-
  This turns JSON into TOML that you would also write by hand. Objects become tables with a heading, and a list of objects becomes repeated [[headings]].

  TOML has no null. If your JSON has one, the key is left out and a note tells you where it was.
steps:
  - 'Paste the JSON, or drop a .json file.'
  - 'Turn on Write dates if the texts with dates should become TOML dates.'
  - 'Copy the TOML or download it as a file.'
examples:
  - title: 'Settings for a small server'
    input: |-
      {
        "title": "Harbour cams",
        "server": { "host": "0.0.0.0", "port": 8080, "tls": null },
        "camera": [
          { "name": "north pier", "fps": 15 },
          { "name": "lock 2", "fps": 25 }
        ]
      }
    note: 'tls is null and therefore missing in the result. The two cameras become two [[camera]] tables.'
  - title: 'Names with dots and spaces'
    input: '{ "files": { "readme.md": 3, "my notes": 1 }, "tags": ["a", "b"] }'
    note: 'A dot would start a nested table, so "readme.md" gets quotes. tags moves above [files], because it belongs to the top level.'
options:
  - name: 'Write dates'
    description: 'Off by default. Texts such as 2025-11-03 or 2025-11-03T14:30:00Z lose their quotes and become dates.'
errorReference:
  - code: TOML_NEEDS_OBJECT
    description: 'The document is a list or a single value. A TOML file is always a table.'
  - code: TOML_NULL_DROPPED
    description: 'Warning. One or more values are null and were left out.'
  - code: TOML_INTEGER_TOO_LARGE
    description: 'A whole number does not fit in 64 bits.'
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
    description: 'The document has more than 100 levels.'
  - code: INPUT_TOO_COMPLEX
    description: 'The document has more than 500,000 values.'
faq:
  - question: 'Why is the order different from my JSON?'
    answer: 'Simple values have to stand above the first table heading. If they came after [server], they would belong to the server.'
  - question: 'How do I convert a list?'
    answer: 'Give it a name first: {"items": [ … ]}. TOML can''t start with a list.'
  - question: 'Which TOML version is the result?'
    answer: 'It is valid in 1.0 and in 1.1, so older programs can read it too.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## What the values turn into

| JSON | TOML |
| --- | --- |
| `{"a": {"b": 1}}` | `[a]` and `b = 1` |
| `[{"x": 1}, {"x": 2}]` | two `[[tables]]` |
| `[1, {"x": 2}]` | `[1, { x = 2 }]` |
| `{}` | an empty table |
| `null` | left out |

## TOML troubleshooting

**The program says a key is unknown.** Many config files want certain names and tables. The converter can't know them. Compare the result with the documentation of the program.

**A date is refused.** Some programs expect a real date and others a text. Try it with **Write dates** on or off.

**"does not fit in the 64 bits".** Long IDs are safer as text. Put the number in quotes in your JSON.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

The conversion runs in your browser, and the JSON is not sent to our servers. 213 test documents were converted to TOML, read with Python's tomllib, and had the same content as before.
