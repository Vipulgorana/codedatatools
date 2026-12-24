---
headings:
  definition: When is a one-line query useful?
  steps: How to minify SQL
  examples: Multi-line SQL and the one-line result
  options: Dialect and comment options
showExampleSizes: true
definition: |-
  An environment variable, a shell command or a JSON field is easier to handle when the query has no line breaks. SQL Minifier joins the lines and squeezes the spacing outside quotes.

  Line comments are the risk when you do this by hand: everything after -- would become part of the comment. The tool removes them, or keeps a line break after each one.
steps:
  - Paste the query into Input SQL, or upload a .sql file.
  - Choose the Dialect, and decide whether Remove comments stays on.
  - The query on one line appears on the right. For more than 512 KiB, select Minify SQL.
  - Copy the line or download it.
examples:
  - title: A script with comments and a hint
    input: "-- nightly report\nSELECT /*+ INDEX(o idx) */ id,\n       total   -- in cents\nFROM orders\nWHERE note = 'two  spaces';"
    note: 'Both line comments are removed. The hint is kept, and so are the two spaces inside the string.'
  - title: Characters that must not touch
    input: "SELECT 1 - - 2;\nSELECT 'a' || 'b';"
    note: 'The two minus signs keep a space between them, because -- would start a comment. Both statements keep their semicolons.'
options:
  - name: Dialect
    description: Standard SQL, PostgreSQL, MySQL or SQL Server. It decides what counts as a name, a string or a comment.
  - name: Remove comments
    description: On by default. Optimizer hints and MySQL /*! */ comments are kept either way.
errorReference:
  - code: SQL_EMPTY_INPUT
    description: 'There is no SQL in the input.'
  - code: SQL_UNTERMINATED_STRING
    description: 'A string has no closing quote.'
  - code: SQL_UNTERMINATED_DOLLAR_QUOTE
    description: 'A PostgreSQL string that starts with $tag$ has no second $tag$.'
  - code: SQL_UNTERMINATED_IDENTIFIER
    description: 'A quoted name has no closing quote, backtick or square bracket.'
  - code: SQL_UNTERMINATED_COMMENT
    description: 'A comment starts with /* and never ends.'
  - code: SQL_UNBALANCED_PARENS
    description: 'A round bracket has no partner.'
  - code: SQL_TOKEN_MISMATCH_INTERNAL
    description: 'The short query did not contain the same parts as yours, so it was thrown away. This is a fault in the tool. Please report it.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: INPUT_INVALID_UTF8
    description: 'The file is not UTF-8 text. Save it as UTF-8 and upload it again.'
  - code: INPUT_TOO_LARGE
    description: 'The query is larger than 10 MiB.'
  - code: INPUT_TOO_DEEP
    description: 'Parentheses are nested more than 2,500 levels deep.'
  - code: INPUT_TOO_COMPLEX
    description: 'The input has more than 1,500,000 words, numbers and signs.'
  - code: OUTPUT_TOO_LARGE
    description: 'The result would be larger than 20 MiB.'
  - code: INPUT_BOM_STRIPPED
    description: 'Info. An invisible byte order mark was removed from the start.'
faq:
  - question: Does a shorter query run faster?
    answer: 'Not noticeably. The database parses it into the same plan. Minify for transport and storage, not for speed.'
  - question: Why is the output still on two lines?
    answer: 'Remove comments is off and the script has a line comment. The line break after it has to stay, or the rest of the query would be commented out. In SQL Server scripts, GO also keeps its own line.'
  - question: Can I minify several statements at once?
    answer: 'Yes. They stay in order, separated by their semicolons, on the same line.'
  - question: Does it hide or protect my query?
    answer: 'No. Anyone can read or reformat a one-line query. Do not treat it as a way to conceal logic or secrets.'
relatedGuideIds: [sql-quotes]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Choose MySQL for hash comments

`#` starts a comment only in MySQL. With another dialect selected, `select 1 # x` followed by `from t` on the next line becomes `select 1 # x from t`. A MySQL server would then ignore `from t`. Select MySQL for MySQL scripts.

## Choose SQL Server when the script has GO

`GO` separates batches only when it stands alone on a line. With **SQL Server** selected, `select 1`, `go` and `select 2` stay on three lines. With another dialect they become `select 1 go select 2`, where `go` is read as a column name. Remove sqlcmd commands such as `:setvar` first, because they are not supported.

To make a minified query readable again, use the [SQL Formatter](/sql-formatter). To place it in a JSON value, run it through [JSON Escape](/json-escape).

## SQL minifier troubleshooting

**A string or comment never ends.** Check the dialect first, because `\'` and nested block comments are not read the same way by every database.

**`--x` turned into `- -x` under MySQL.** MySQL needs a space after `--` for a comment, so without it the text means minus minus. Add the space if you meant a comment.

**A comment you need disappeared.** Turn off **Remove comments** and minify again.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Parenthesis depth | `2,500` |
| Generated SQL | `20 MiB` |

Your browser does the work. The script is not uploaded to our servers and is never run.
