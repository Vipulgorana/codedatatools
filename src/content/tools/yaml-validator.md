---
headings:
  definition: 'Broken syntax and values that surprise you'
  steps: How to validate a YAML file
  examples: Files that pass and what to look at
showExampleSizes: false
definition: |-
  Paste a file to find out whether it is valid YAML. If it is not, YAML Validator takes you to the line and column of the first error. Your text is never changed.

  A file can be valid and still surprise you. The validator also warns about repeated keys, and about values such as no, 0644 or 3.10 that do not mean what they look like in every program.
steps:
  - Paste YAML into Input YAML, choose Upload for a .yaml or .yml file, or select Sample.
  - The verdict appears by itself.
  - If the file is invalid, use the Jump to line button, and correct it. Only the first error is shown.
  - If it is valid, read the warnings. Each one links to its value.
examples:
  - title: CI settings with values that change
    input: |
      language: python
      python:
        - 3.9
        - 3.10
      notifications: off
      matrix:
        include:
          - os: linux
            experimental: false
    note: 'The syntax is valid, but 3.10 is a number and becomes 3.1, so the wrong Python version is installed. The word off is text in YAML 1.2 and false in YAML 1.1. Quotes solve both.'
  - title: Compose file with a file mode
    input: |
      services:
        backup:
          image: alpine:3.21
          secrets:
            - source: backup_key
              mode: 0400
          restart: "no"
      secrets:
        backup_key:
          file: ./backup.key
    note: 'YAML 1.1 reads 0400 as an octal number, which is 256. YAML 1.2 reads the number 400. "no" needs no warning, because it has quotes.'
  - title: CloudFormation file with custom tags
    input: |
      Resources:
        Queue:
          Type: AWS::SQS::Queue
      Outputs:
        QueueUrl:
          Value: !Ref Queue
        QueueArn:
          Value: !GetAtt Queue.Arn
    note: 'Tags such as !Ref are valid YAML, so they are accepted. Whether the resource name after the tag exists is for CloudFormation to check.'
errorReference:
  - code: YAML_EMPTY_INPUT
    description: 'There is nothing but spaces and line breaks.'
  - code: YAML_TAB_INDENT
    description: 'A line is indented with a tab. YAML allows only spaces there.'
  - code: YAML_BAD_INDENT
    description: 'A line starts further right than its neighbors, although nothing before it opens a new level.'
  - code: YAML_UNCLOSED_STRING
    description: 'A quoted value never ends, or continues on a line that is not indented enough.'
  - code: YAML_UNCLOSED_FLOW
    description: 'An inline [list] or {mapping} has no closing bracket, or two entries have no comma between them.'
  - code: YAML_INVALID_ESCAPE
    description: 'A double-quoted value has an unknown backslash sequence, often from a Windows path or a regular expression. Single quotes keep backslashes as they are.'
  - code: YAML_UNKNOWN_ALIAS
    description: 'An alias such as *defaults comes before its &defaults, is misspelled, or is in another document.'
  - code: YAML_SYNTAX_ERROR
    description: 'The structure is not valid. The message says what was found.'
  - code: YAML_INVALID_ANCHOR
    description: 'An & at the start of a value is not followed by a name.'
  - code: YAML_INVALID_ALIAS
    description: 'A * at the start of a value is not followed by a name. Cron schedules need quotes for this reason.'
  - code: YAML_INVALID_TAG
    description: 'A tag has a bracket or comma directly after its name.'
  - code: YAML_EOF
    description: 'Reserved for input that ends where a value must follow.'
  - code: YAML_DUPLICATE_KEY
    description: 'Warning. The same key appears twice at the same level. The YAML specification does not allow this, but many parsers accept it and keep only one value.'
  - code: YAML_11_BOOLEAN
    description: 'Warning. An unquoted yes, no, on or off.'
  - code: YAML_11_NUMBER
    description: 'Warning. YAML 1.1 and 1.2 disagree about a number: a leading zero, colons as in 22:22, or underscores.'
  - code: YAML_DROPPED_ZERO
    description: 'Warning. A number with decimals ends in zero, so 3.10 becomes 3.1.'
  - code: YAML_ONLY_TEXT
    description: 'Warning. The file is valid, but it is only one text because no colon is followed by a space.'
  - code: YAML_UNQUOTED_TEMPLATE
    description: 'Warning. An unquoted {{ name }} is not text in YAML. Put quotes around it.'
  - code: YAML_MORE_WARNINGS
    description: 'Warning. The list stops after 50 warnings.'
  - code: INPUT_TOO_LARGE
    description: 'The file is larger than 10 MB.'
  - code: INPUT_TOO_DEEP
    description: 'The nesting is deeper than 250 levels, a limit of this tool.'
  - code: INPUT_TOO_COMPLEX
    description: 'There are more than 1,000,000 values and collections, a limit of this tool.'
faq:
  - question: Does it check Kubernetes, GitHub Actions or Compose rules?
    answer: 'No. It checks YAML itself. A misspelled field name is valid YAML. Use kubectl apply --dry-run=server, docker compose config --quiet or the editor of GitHub for those rules.'
  - question: Which YAML version does it use?
    answer: 'YAML 1.2, the current version. Many programs still follow parts of YAML 1.1, so the validator warns where the two versions give a different value.'
  - question: Why is there no warning about the on key in my workflow?
    answer: 'GitHub Actions uses on as the name of its trigger and reads it as text. The validator recognizes such a file by its top-level jobs key.'
  - question: Is a repeated key an error?
    answer: 'By the specification, yes. Because many programs accept such files and silently drop one value, the validator reports it as a warning and still checks the rest of the file.'
  - question: How is this different from the YAML formatter?
    answer: 'The validator only reports. It also accepts custom tags and compares YAML versions. The formatter rewrites the file with even indentation and refuses custom tags.'
relatedGuideIds: [json-vs-yaml, yaml-multiline-strings]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
---

## Values that need quotes

| Written | YAML 1.2 | YAML 1.1, such as PyYAML | Safe form |
| --- | --- | --- | --- |
| `no` | text | `false` | `"no"` |
| `0644` | `644` | `420` | `"0644"` |
| `22:22` | text | `1342` | `"22:22"` |
| `1_000` | text | `1000` | `1000` |
| `3.10` | `3.1` | `3.1` | `"3.10"` |

The country code of Norway is the best known case: a list of countries with `no` in it turns into a list with `false`. A port mapping such as `22:22` is read in base 60, which is why Compose files put ports in quotes.

## Checking YAML from the command line

With Python and the PyYAML package installed:

<pre tabindex="0"><code>python3 -c "import yaml; yaml.safe_load(open('file.yaml'))"</code></pre>

It prints nothing when the file loads and names the line when it does not. PyYAML follows the older YAML 1.1 rules, where an unquoted `yes` or `no` is read as true or false.

## YAML troubleshooting

**The error is on a line that looks right.** Look at the line before it. A missing quote or bracket is often noticed only later.

**The message is "Expected a key with a colon and a space after it".** Usually a colon has no space after it, or a line has moved to the left. `port:8080` is one text, `port: 8080` is a key and a value.

**The file is valid, but a setting has no effect.** It may be under the wrong parent. Convert the file with [YAML to JSON](/yaml-to-json) to see where each value belongs, or indent it evenly with the [YAML Formatter](/yaml-formatter).

**A value starts with `@`, `%`, a backtick or `*`.** These characters have a meaning in YAML or are reserved. Put the value in quotes, as in `schedule: "*/5 * * * *"`.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MB` |
| Updates as you type | `1 MB` |

Two rare cases differ from the specification. A text or inline list that continues on the next line is accepted even when that line is not indented enough. A line such as `- item` that is indented below a finished value is reported as an error, although YAML would join both into one text.

The check runs in your browser, and the file is not sent to our servers.
