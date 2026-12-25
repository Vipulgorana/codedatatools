---
title: How JSON minification preserves data
description: How much smaller minified JSON gets before and after gzip, which spaces can go, and why JSON.parse with JSON.stringify can change your numbers.
topic: data
datePublished: 2026-12-15
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [json-minifier, json-formatter]
---

Minifying JSON removes the spaces and line breaks between values, and nothing else. The data stays the same as long as the tool copies your numbers and strings as they are. Many scripts don't do that, because they use `JSON.parse` and `JSON.stringify`.

## How much smaller does the file get?

That depends on how deeply the data is nested, and on whether your server compresses it. We ran two public files through our [JSON Minifier](/json-minifier). Sizes are in bytes.

The `package-lock.json` of npm 12.2.3:

| Sent as | Indented | Minified | Saved |
| --- | --- | --- | --- |
| Plain | 437,638 | 315,349 | 28% |
| With gzip | 68,217 | 64,701 | 5% |
| With Brotli | 51,758 | 50,464 | 2.5% |

A map of the US states in GeoJSON, indented with 2 spaces. Each coordinate has its own line, so there is a lot of white space:

| Sent as | Indented | Minified | Saved |
| --- | --- | --- | --- |
| Plain | 305,129 | 87,637 | 71% |
| With gzip | 34,587 | 28,122 | 19% |
| With Brotli | 23,221 | 20,680 | 11% |

So turn on compression first if you control the server. Minifying pays off most where nothing compresses the data: a database column, a queue message, an environment variable or a cookie.

## Which spaces can go

JSON allows four characters between values: the space, the tab, the line feed and the carriage return. All of them can be removed there. Inside quotes they are part of the text, so `"New York"` keeps its space.

A file with real line breaks between records, one JSON value per line, is a different format (JSON Lines). There the line breaks have to stay.

## What JSON.parse and JSON.stringify change

`JSON.stringify(JSON.parse(text))` is the usual one-line minifier in JavaScript. It reads the text into JavaScript values and writes new text from them, and some details don't survive:

| In the file | After the round trip |
| --- | --- |
| `12345678901234567890` | `12345678901234567000` |
| `1.00` | `1` |
| `-0` | `0` |
| `1e400` | `null` |
| `{"a":1,"a":2}` | `{"a":2}` |
| `{"b":1,"2":1}` | `{"2":1,"b":1}` |

Rounded IDs are the ones that hurt in practice. [Why large numbers change in JSON](/guides/large-numbers-in-json) explains how to spot them. The others matter when something compares the text itself, such as a signature or a checksum.

Our minifier never turns your values into JavaScript numbers or objects. It checks the syntax, copies each value character by character and skips the space between them.

## When to leave the file alone

Files that people edit, such as configuration in a Git repository, are better off indented. A change then shows up as one line in the diff, not as one changed line that holds the whole file. If you only have the minified version, the [JSON Formatter](/json-formatter) puts the line breaks back.

If a file is signed, don't minify it at all. The signature covers the exact bytes.

## References

- [RFC 8259: The JavaScript Object Notation (JSON) Data Interchange Format](https://datatracker.ietf.org/doc/html/rfc8259)
- [ECMAScript: JSON.stringify](https://tc39.es/ecma262/#sec-json.stringify)
- [npm 12.2.3 package-lock.json](https://github.com/npm/cli/blob/v12.2.3/package-lock.json)
