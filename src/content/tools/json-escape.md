---
headings:
  definition: When do you need to escape text for JSON?
  steps: How to escape text for a JSON string
  examples: Text before and after escaping
  options: Escaping options
showExampleSizes: false
definition: |-
  A JSON string cannot contain a raw line break or tab, and a double quote or backslash inside it needs a backslash in front. JSON Escape makes those changes, so that you can put a SQL query, a certificate or a block of HTML into a JSON field.

  By default the result has no surrounding quotes, ready to paste between quotes that are already in your file.
steps:
  - Paste your text into Text, or upload a .txt file.
  - Turn on Wrap in double quotes if you need a complete string value.
  - The escaped text appears as you type.
  - Copy the result and paste it into your JSON.
examples:
  - title: Quotes and a Windows path
    input: |
      Hello "Ada"
      Path: C:\logs\app.json
    note: 'The two lines become one, with \n between them. Each quote gets a backslash, and each backslash is doubled.'
  - title: A query on several lines
    input: |
      SELECT name
      FROM users
      WHERE role = "admin";
    note: 'The line breaks survive as \n, so the program that reads the JSON gets the query on three lines again.'
options:
  - name: Wrap in double quotes
    description: Adds the opening and closing quote, so the result is a JSON value by itself.
  - name: Escape non-ASCII
    description: Writes characters such as é or € as codes, for systems that only accept ASCII. An emoji becomes two codes.
  - name: Escape forward slash
    description: Writes / as \/. JSON does not require it, but it stops the text </script> from ending a script block in an HTML page.
errorReference:
  - code: INPUT_UNPAIRED_SURROGATE
    description: 'Warning. The text contains half of a character. It was written as \uXXXX, but other programs may refuse it.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 50 MB. Escaping can make a text up to 6 times longer.'
faq:
  - question: Which characters have to be escaped in JSON?
    answer: 'The double quote, the backslash and the control characters below U+0020, which include line breaks and tabs. Single quotes and forward slashes can stay as they are.'
  - question: Can I escape a whole JSON document this way?
    answer: 'Yes, and that is how JSON is stored inside a string field of another document. Turn on the outer quotes, then paste the result as the value. If you only want the file on one line, use a minifier instead.'
  - question: What happens to Windows line endings?
    answer: 'The editor turns CRLF into LF when you paste or upload, so the result contains \n. If the receiving system needs \r\n, replace each \n in the result.'
  - question: Why did my backslashes double?
    answer: 'The tool treats everything you paste as plain text. If it was already escaped, the existing \n is two ordinary characters and becomes \\n. Decode it first, or use it as it is.'
relatedGuideIds:
  - fix-invalid-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## What each character becomes

| In your text | In the JSON string |
| --- | --- |
| `"` | `\"` |
| `\` | `\\` |
| Line break | `\n` |
| Tab | `\t` |
| Carriage return | `\r` |
| Other control characters | `\u` and four digits, such as `\u0001` |

Everything else can stay, including `'`, `/`, accented letters and emoji.

## Putting the result into a file

With the default settings, paste between the quotes of an existing value:

<pre tabindex="0"><code>"query": "SELECT name\nFROM users"</code></pre>

With **Wrap in double quotes**, paste directly after the colon. Doing both gives two quotes in a row, which is invalid JSON.

To avoid the `\n` marks in a long query, put it on one line with the [SQL Minifier](/sql-minifier) before you escape it.

Escaping does not make text safe to run. A query that is escaped for JSON can still carry an SQL injection when your program executes it.

## Escaping text in your own code

Don't replace the characters one by one. Every language has a function that does it and adds the outer quotes:

<pre tabindex="0"><code>// JavaScript
JSON.stringify(text)

# Python
json.dumps(text, ensure_ascii=False)

# Command line, for a whole file
jq -Rs . notes.txt</code></pre>

Better still, build the object and convert it as a whole, as in `JSON.stringify({ query: text })`. Then no quote can be forgotten.

## Escaping quotes and backslashes

These two cause most broken JSON strings.

| Text | Escaped for JSON |
| --- | --- |
| `He said "hi"` | `He said \"hi\"` |
| `C:\temp\new` | `C:\\temp\\new` |

A single quote needs no escape, and `\'` is not valid JSON. To check a string you have escaped by hand, paste it with its outer quotes into the [JSON Validator](/json-validator).

## Escape troubleshooting

**The file is invalid after pasting.** Check for a missing or doubled quote at each end of the value. The [JSON Validator](/json-validator) shows the line and column.

**A `</script>` in the value breaks an HTML page.** Turn on **Escape forward slash**. The string still reads back as `</script>`.

**Warning `INPUT_UNPAIRED_SURROGATE`.** The text holds half of a character, often because it was cut at a fixed length. Copy it again from the source.

To go the other way, use [JSON Unescape](/json-unescape).

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `50 MB` |
| Updates as you type | Up to `5 MB` |

Text above `128 KiB` is escaped in a background thread that you can cancel. A result too large to preview can still be copied or downloaded.

The text is escaped by your browser and is not sent to our servers. Think before you paste a private key or password, because the result on your clipboard is just as sensitive.
