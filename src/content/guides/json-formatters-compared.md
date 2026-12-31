---
title: Which JSON formatters change your numbers?
description: We pasted the same JSON into four formatters. Two changed a long ID, a price and a large number. See the results and the line to repeat the test.
topic: data
datePublished: 2026-12-31
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-31
relatedToolIds:
  - json-formatter
  - json-validator
  - json-diff
---

A formatter should only add spaces and line breaks. Some also rewrite the values, because they read the JSON into JavaScript and write it out again. You can find out with one line.

## The test line

```json
{"id":918376628608843776,"price":12.50,"big":1e400,"name":"a","name":"b"}
```

It holds a long ID, a price with a final zero, a number too large for JavaScript and a key used twice. Paste it into a formatter, format it and compare.

## What we saw on 31 December 2026

| Formatter | Long ID | `12.50` | `1e400` |
| --- | --- | --- | --- |
| [jsonformatter.org](https://jsonformatter.org), Format / Beautify | `918376628608843800` | `12.5` | `null` |
| [codebeautify.org](https://codebeautify.org/jsonviewer) JSON Viewer, Beautify | `918376628608843800` | `12.5` | `null` |
| [jsoneditoronline.org](https://jsoneditoronline.org), format | Unchanged | Unchanged | Unchanged |
| [JSON Formatter](/json-formatter) on this site | Unchanged | Unchanged | Unchanged |

The key used twice was handled in three ways:

- jsonformatter.org and codebeautify.org kept only `"name": "b"`, without a message.
- jsoneditoronline.org reported a duplicate key and did not format the text. The number results above are from the line without the second `name`.
- Our formatter kept both and showed a warning.

These are results for the named button on that day. A site can change, so run the line yourself before you rely on it.

## Why it matters

The first two results are not the same data as the input. A lookup with the rounded ID finds nothing, or finds another record. A signature over the changed text no longer matches. `null` in place of a number can pass a test and fail later.

[RFC 8259](https://datatracker.ietf.org/doc/html/rfc8259#section-6) lets a program limit the size and precision of the numbers it accepts, so this is not forbidden. It is still not what you asked a formatter to do. [Why large numbers change in JSON](/guides/large-numbers-in-json) explains the limit.

## Command line tools

`jq` 1.7 keeps the ID and `12.50` and writes the large number as `1E+400`. Python's `json.tool` keeps the ID, writes `12.5` and turns `1e400` into `Infinity`, which is not valid JSON. Both keep only the last of the two names.

After formatting a file you care about, compare it with the original in [JSON Diff](/json-diff), or check the syntax in the [JSON Validator](/json-validator).
