---
title: 'How to fix invalid JSON errors'
description: See what JSON parse errors in Chrome, Node.js and Python mean, find the mistake behind each message and fix it, with broken and corrected examples.
topic: data
datePublished: 2026-12-15
dateModified: 2026-12-23
status: published
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
relatedToolIds:
  - json-validator
  - json-repair
  - json-formatter
  - json-schema-validator
  - json-schema-generator
  - json-diff
  - json-escape
  - json-minifier
  - json-to-csv
  - json-to-typescript
  - json-to-xml
  - json-to-yaml
  - json-unescape
  - json-viewer
---

A JSON error message tells you where the parser gave up. The mistake is at that place or shortly before it. Start with the first error only, correct it and parse again, because later errors are often caused by the first one.

To get a line and column for your own text, paste it into the [JSON Validator](/json-validator).

## Find your error message

Chrome, Edge and Node.js share one JavaScript engine, so they show the same text. Many messages also end with a position or quote a part of your input.

| Chrome and Node.js | Usual cause |
| --- | --- |
| `Unexpected token '<'` | You received an HTML page |
| `Unexpected end of JSON input` | The text is empty or was cut off |
| `Expected property name or '}'` | A key in single quotes or without quotes, or a comment |
| `Expected double-quoted property name` | A comma after the last entry |
| `Expected ',' or '}' after property value` | A missing comma, or a quote inside a string |
| `Bad control character in string literal` | A real line break or tab inside a string |
| `Bad escaped character` | A single backslash, often in a Windows path |
| `Unexpected non-whitespace character after JSON` | A second document after the first one |
| `"[object Object]" is not valid JSON` | The value was already an object |

Python uses other words for the same mistakes:

| Python | Usual cause |
| --- | --- |
| `Expecting value` | HTML, an empty text, or a word such as `True` |
| `Expecting property name enclosed in double quotes` | A key in single quotes or without quotes, or a comment |
| `Illegal trailing comma before end of object` | A comma after the last entry |
| `Expecting ',' delimiter` | A missing comma, or a quote inside a string |
| `Invalid control character at` | A real line break or tab inside a string |
| `Invalid \escape` | A single backslash |
| `Extra data` | A second document after the first one |

Python versions before 3.13 report a comma after the last entry of an object as `Expecting property name enclosed in double quotes`. Firefox uses its own wording and starts each message with `JSON.parse:`.

## Unexpected token '<': the server sent HTML

The `<` is the first character of `<!DOCTYPE html>` or `<html>`. Your code asked for JSON and got a web page, usually a 404 page, a login page or an error page from a proxy. There is nothing to repair in the text. Look at what came back:

```js
const response = await fetch('/api/orders');
const body = await response.text();
if (!response.ok || !response.headers.get('content-type')?.includes('json')) {
  throw new Error(`HTTP ${response.status}: ${body.slice(0, 200)}`);
}
const orders = JSON.parse(body);
```

The status and the first 200 characters normally show the reason, such as a wrong address or an expired session.

## Unexpected end of JSON input

The parser reached the end and still expected something. If the text is empty, check whether the response has a body at all. A `204 No Content` response has none, so `response.json()` fails on it.

If the text starts correctly and then stops, it was cut off. Common reasons are a download that was interrupted, a log system that shortens long lines, and a database column that is too small. Adding the missing brackets makes the text valid, but the lost data stays lost. Get the complete document again.

## A comma that is missing or left over

Broken:

```json
{
  "name": "backup",
  "keep": 14
  "target": "s3"
}
```

Chrome points to line 4, column 3, where `"target"` starts. The comma belongs at the end of line 3:

```json
{
  "name": "backup",
  "keep": 14,
  "target": "s3"
}
```

This is why it helps to look one line up. The opposite mistake is a comma after the last entry, which JavaScript allows and JSON does not:

```json
{
  "name": "backup",
  "keep": 14,
}
```

Delete the comma after `14`.

## Quotes inside a string

Broken:

```json
{"title": "The "big" release"}
```

The string ends at the second quote, so the parser sees `big` where it expects a comma. Put a backslash before each inner quote:

```json
{"title": "The \"big\" release"}
```

Backslashes and line breaks need the same treatment: write `\\` for a backslash and `\n` for a line break. For a longer text, let [JSON Escape](/json-escape) do it. If you build JSON by joining strings in code, use `JSON.stringify` or `json.dumps` instead, which escape everything for you.

## Text that comes from another language

A Python dictionary or a JavaScript object looks like JSON but follows other rules:

| Found in the text | JSON needs |
| --- | --- |
| `'name'` or `name` as a key | `"name"` |
| `True`, `False`, `None` | `true`, `false`, `null` |
| `undefined` | `null`, or leave the key out |
| `NaN`, `Infinity` | `null` or a string, depending on what the reader expects |
| `// comment` | Nothing. JSON has no comments |

The better fix is usually in the program that wrote the text: `print(data)` in Python shows a dictionary, while `print(json.dumps(data))` writes JSON. For a text you only have as it is, [JSON Repair](/json-repair) converts quotes, comments and Python values, adds missing commas and brackets, and lists each change. It does not guess what `NaN` should be.

One trap remains. Python accepts `NaN` when it reads JSON and also writes it, although the standard does not allow it. A file can therefore work in Python and fail in the browser. `json.dumps(data, allow_nan=False)` raises an error instead.

## An object where text was expected

`"[object Object]" is not valid JSON` means that `JSON.parse` got an object and turned it into text first. The data was already parsed, for example by `response.json()`. Remove the extra `JSON.parse`. In the same way, `"undefined" is not valid JSON` means that the variable was empty.

## The text looks correct but still fails

- **Several documents in one file.** Files with one JSON value per line are called [JSON Lines](/guides/json-lines) or NDJSON. `JSON.parse` rejects such a file, so split the text at the line breaks and parse each line. Our [JSON Validator](/json-validator) checks these files line by line.
- **Curly quotes.** `“` and `”` are not JSON quotes. Word processors and chat apps insert them.
- **An [invisible](/guides/invisible-characters) first character.** Some editors save a byte order mark at the start of a file. `JSON.parse` rejects it, and Python tells you to decode the file as `utf-8-sig`.
- **A sentence around the JSON.** AI chatbots often add an introduction or a Markdown fence. Copy only the part from the first bracket to the last, or paste the whole answer into [JSON Repair](/json-repair).

## Valid, but still wrong

Valid JSON can lack a field or hold text where a number belongs. The [JSON Schema Validator](/json-schema-validator) checks a document against such rules. Long IDs are another case: they can change without any error, as explained in [why large numbers change in JSON](/guides/large-numbers-in-json).

## References

- [RFC 8259: The JavaScript Object Notation (JSON) Data Interchange Format](https://datatracker.ietf.org/doc/html/rfc8259)
- [MDN: JSON.parse errors](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Errors/JSON_bad_parse)
- [Python documentation: json](https://docs.python.org/3/library/json.html)
