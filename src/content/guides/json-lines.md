---
title: 'JSON Lines (JSONL): when it beats a JSON array'
description: What a .jsonl file is, why JSON.parse fails on it, how to convert it both ways, and how much memory it saved in a test with 500,000 records.
topic: data
datePublished: 2026-12-24
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [jsonl-viewer, json-viewer, json-to-csv, json-validator, json-minifier]
---

A JSON Lines file has one complete JSON value on every line, with no brackets around them and no commas between them. Use it for logs, exports and anything that grows or is too large to load at once. Use an ordinary JSON array for a response that a program reads in one go.

```text
{"id":1,"event":"view"}
{"id":2,"event":"buy"}
```

The usual file endings are `.jsonl` and `.ndjson`. They mean the same thing.

To look into such a file, open it in the [JSONL Viewer](/jsonl-viewer). It shows the records as a table and names the lines that are not valid.

## Why does JSON.parse fail?

Because the file as a whole isn't a JSON document. After the first line the parser expects the end:

- Node.js and Chrome: `Unexpected non-whitespace character after JSON at position 9`
- Python: `Extra data: line 2 column 1 (char 9)`

Both messages are a good sign. If the error points to the start of the second line, you most likely have JSON Lines and not a broken file. Read it line by line:

```js
const records = text.split('\n').filter(Boolean).map((line) => JSON.parse(line));
```

```python
with open("events.jsonl", encoding="utf-8") as file:
    records = [json.loads(line) for line in file if line.strip()]
```

## What does it save?

Not space. It saves memory, as long as you don't load everything. We wrote 500,000 events, about 70 MB, in both forms and counted the purchases with Node.js 22:

| Task | JSON array | JSON Lines |
| --- | --- | --- |
| File size | 70.0 MB | 69.5 MB |
| With gzip | 4.4 MB | 4.3 MB |
| Time | 0.36 s | 0.39 s |
| Memory | 245 MB | 59 MB |

The array has to be in memory as a whole before the first event can be counted. The other program held one line at a time. A Python script that read the file line by line needed 12 MB. With a file of 2 GB this decides whether the job runs at all.

## The other advantages

- **Adding a record is one write at the end.** In an array you have to remove the closing bracket first.
- **A broken file is not a total loss.** We cut the test file in the middle of a line. 144,546 records were still readable and one was not. The array would have been useless.
- **Ordinary commands work on it.** `head -3` shows three records, `wc -l` counts them, and `grep '"buy"'` finds some.

## Rules that are easy to break

- A record may not contain a real line break. Inside a text it has to be written as `\n`, which every JSON library does by itself. Don't format the records with indentation.
- End the last line with a line break. Otherwise the next record that's added lands on the same line: `{"b":2}{"c":3}`.
- Use UTF-8 without a byte order mark.

## Converting

With `jq`, on the command line:

```sh
jq -c '.[]' events.json > events.jsonl    # array to lines
jq -s '.' events.jsonl > events.json      # lines to array
```

`-s` loads the whole file, so the second line needs memory again. If someone has formatted the records with indentation, `jq -c .` puts each one back on a line.

Without installing anything, paste the records into the [JSON Viewer](/json-viewer). It reads JSON Lines and shows them as one list. The [JSON to CSV Converter](/json-to-csv) makes a table of them, and the [JSON Validator](/json-validator) checks each line. The [JSON Minifier](/json-minifier) removes spaces and keeps one record on each line.

## When an array is better

Stay with a normal JSON array for an API that returns a page of 50 items. Every client can read it without extra code, and `response.json()` in the browser fails on JSON Lines. The same goes for configuration files, which people edit by hand.

## References

- [JSON Lines](https://jsonlines.org/)
- [RFC 8259: The JSON data interchange format](https://www.rfc-editor.org/rfc/rfc8259)
- [jq manual](https://jqlang.org/manual/)
