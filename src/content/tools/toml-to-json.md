---
headings:
  definition: 'Reading TOML outside its program'
  steps: 'Convert TOML to JSON'
  examples: 'Two config files'
  options: 'Settings'
showExampleSizes: false
definition: |-
  TOML is the format of pyproject.toml, Cargo.toml and many other config files. It is pleasant to write by hand, but few command line tools can read it. As JSON you can search it, compare it or feed it to a script.

  The converter also works as a checker. If the file has a mistake, you see the line and what is wrong with it.
steps:
  - 'Paste the TOML, or drop the file.'
  - 'Read the error if there is one. The link jumps to the place.'
  - 'Choose the indent, or one line.'
  - 'Copy the JSON or download it.'
examples:
  - title: 'A Python project'
    input: |-
      [project]
      name = "tidewatch"
      version = "0.4.1"
      dependencies = ["httpx>=0.27", "rich"]

      [project.scripts]
      tidewatch = "tidewatch.cli:main"

      [tool.ruff]
      line-length = 100
    note: '[project.scripts] is a table inside [project], so it ends up inside the project object.'
  - title: 'Dates, underscores and a list of tables'
    input: |-
      released = 2025-03-04T09:30:00Z
      max_upload = 25_000_000

      [[mirror]]
      host = "fra1"

      [[mirror]]
      host = "ams2"
      weight = 0.5
    note: 'JSON has no dates, so the date becomes a text. The underscore only helps the eye and is dropped. [[mirror]] twice makes a list with two objects.'
options:
  - name: 'Indent'
    description: '2 spaces, 4 spaces, tabs, or everything on one line.'
errorReference:
  - code: TOML_SYNTAX
    description: 'Something is missing or left over, for example a = after a key or a comma in a list.'
  - code: TOML_KEY
    description: 'A key is missing, or has characters that need quotes.'
  - code: TOML_DUPLICATE_KEY
    description: 'A key or table is defined twice.'
  - code: TOML_TABLE_CONFLICT
    description: 'A name is used as a table in one place and as something else in another.'
  - code: TOML_STRING
    description: 'A text is not closed, or a backslash is followed by the wrong character.'
  - code: TOML_NUMBER
    description: 'A number starts with a zero, has a stray character, or needs more than 64 bits.'
  - code: TOML_DATE
    description: 'The date or time does not exist, such as February 30.'
  - code: TOML_VALUE
    description: 'A value is missing, or a text has no quotes.'
  - code: TOML_CONTROL_CHARACTER
    description: 'The file has a control character that TOML does not allow.'
  - code: TOML_NOT_IN_JSON
    description: 'Warning. JSON cannot write inf or nan, so the value became null.'
  - code: TOML_LARGE_INTEGER
    description: 'Info. A whole number is larger than JavaScript can hold exactly.'
  - code: TOML_EMPTY_INPUT
    description: 'There is nothing to convert.'
  - code: INPUT_TOO_COMPLEX
    description: 'The file has more than 100 levels or 500,000 values.'
  - code: INPUT_TOO_LARGE
    description: 'The file is larger than 5 MiB.'
faq:
  - question: 'Which version of TOML does it read?'
    answer: '1.1, which came out in December 2025, and with it every 1.0 file. New in 1.1 are line breaks and a last comma inside { }, times without seconds, and the escapes \e and \x41. A program that only knows 1.0 will refuse those.'
  - question: 'What happens to my comments?'
    answer: 'They are lost, because JSON has no comments. Keep the TOML file as the original.'
  - question: 'Does the order stay the same?'
    answer: 'Yes. The keys come out in the order of the file.'
  - question: 'Can I turn the JSON back into TOML?'
    answer: 'Yes, with [JSON to TOML](/json-to-toml), but dates stay in quotes unless you turn on Write dates.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## How TOML looks as JSON

| TOML | JSON |
| --- | --- |
| `[server]` | `"server": { … }` |
| `[[user]]` | `"user": [ { … } ]` |
| `a.b = 1` | `"a": { "b": 1 }` |
| `0xff` | `255` |
| `2025-03-04` | `"2025-03-04"` |

## TOML troubleshooting

**"Text needs quotes".** `name = tidewatch` is fine in an INI file but not here. Write `name = "tidewatch"`.

**A Windows path gives an error.** In double quotes, `\U` starts a Unicode character. Use single quotes, as in `'C:\Users\kim'`.

**A key landed in the wrong table.** Everything after `[server]` belongs to it until the next table starts. Keys for the top level have to stand above the first table.

**"is defined twice".** You can't open the same table again further down. Move its keys together.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

The file is read in your browser and not sent to our servers. Config files can contain passwords, so take those out before you send the JSON to somebody. The reader passes all 720 files of the official TOML 1.1 test collection, the valid and the broken ones.
