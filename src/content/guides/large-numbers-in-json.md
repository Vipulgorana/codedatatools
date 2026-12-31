---
title: Why large numbers change in JSON
description: Long IDs can lose their last digits when JavaScript reads JSON. See where the limit is, which languages round, and how to keep every digit.
topic: data
datePublished: 2026-12-23
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
relatedToolIds:
  - json-formatter
  - json-diff
  - json-to-typescript
  - json-to-java
  - json-to-csharp
  - json-to-go
  - json-schema-validator
  - csv-to-json
  - json-minifier
  - json-to-csv
  - json-to-xml
  - json-to-yaml
  - json-validator
  - json-viewer
  - number-base-converter
  - xml-to-json
  - yaml-to-json
  - json-to-excel
  - json-to-dart
  - json-to-kotlin
  - json-to-python
  - json-to-rust
  - json-to-toml
---

JSON itself does not limit the size of a number. The program that reads it often does. JavaScript is exact for whole numbers up to 9007199254740991, which has 16 digits. `JSON.parse` rounds most longer IDs, and it does so without an error:

```js
JSON.parse('{"id": 7203685477580712345}').id;
// 7203685477580712000
```

If you control the API, send long IDs as strings. If you do not, there is a way to read them exactly, shown below.

## Signs that this is your problem

- An ID ends in several zeros in your app, but not in the database.
- A request with an ID from a list returns "not found", although the record exists.
- Two different records seem to have the same ID.
- Everything works with test data, because small IDs are not affected.

To be sure, compare the raw response with what your code has. Copy the body as text before it is parsed. Then paste it into [JSON Diff](/json-diff) next to the output of `JSON.stringify`. The tool compares the digits as they are written, so a rounded ID shows up as a change.

## Where the limit comes from

A JavaScript number is a 64-bit floating point value with 53 bits for the digits. Every whole number up to 2<sup>53</sup> − 1 fits, and that value is available as `Number.MAX_SAFE_INTEGER`. After that there are gaps:

| In the JSON | After `JSON.parse` |
| --- | --- |
| `9007199254740991` | `9007199254740991` |
| `9007199254740992` | `9007199254740992` |
| `9007199254740993` | `9007199254740992` |
| `7203685477580712345` | `7203685477580712000` |
| `7203685477580712346` | `7203685477580712000` |

The last two rows are the dangerous case. Two neighboring IDs become the same number, so a program can load or change the wrong record. With 19 digits, the exact values are at least 128 apart.

The standard knows about this. RFC 8259 says that programs agree on whole numbers only between −(2<sup>53</sup>) + 1 and 2<sup>53</sup> − 1.

## Which programs round

| Program | What happens to a 19-digit ID |
| --- | --- |
| JavaScript, `JSON.parse` | Rounded |
| Python, `json.loads` | Exact. Whole numbers have no size limit |
| Go, into `any` | Rounded, because the value becomes a `float64` |
| Go, into an `int64` field | Exact |
| PHP, `json_decode` on a 64-bit system | Exact up to 9223372036854775807, then a rounded float |
| jq 1.7 | Exact when printed as it is, rounded after a calculation |
| Excel, opening a CSV file | Only 15 digits are kept |

So a number can pass through two services without damage and change in the third. One JavaScript step on the way is enough.

## Best fix: send IDs as strings

```json
{"id": "7203685477580712345"}
```

An ID is a label. Nobody adds two of them, so it does not need to be a number. Large APIs do the same: Discord returns its IDs as strings, X tells developers to use string IDs, and the JSON format of Protocol Buffers writes every 64-bit integer as a string.

If other programs already read the number, do not change its type overnight. Add a second field such as `id_str`, move the readers to it, and remove the old field later. A schema with `"type": "string"` for the ID then stops the number from coming back. You can try one in the [JSON Schema Validator](/json-schema-validator).

## When you cannot change the API

`JSON.parse` accepts a function that sees every value. Current browsers also give it the original text of the number, so you can turn long integers into `BigInt`:

```js
const text = await response.text(); // not response.json()

const data = JSON.parse(text, (key, value, context) => {
  const isLongInteger =
    typeof value === 'number' &&
    !Number.isSafeInteger(value) &&
    /^-?\d+$/.test(context.source);
  return isLongInteger ? BigInt(context.source) : value;
});
```

This works in Chrome and Edge from version 114, Firefox from 135, Safari from 18.4, and Node.js 22. In older ones `context` is missing and the code fails, so use a parser library that supports big integers there. Converting after the parse, as in `BigInt(data.id)`, is too late. The digits are already gone.

A `BigInt` causes one more surprise. `JSON.stringify` stops with `Do not know how to serialize a BigInt`. Convert it to a string first, or use `JSON.rawJSON(String(id))` if the receiver insists on a number.

## Decimals and money

Long decimals are cut in the same way, and the way a number is written gets lost too:

| In the JSON | After `JSON.parse` and `JSON.stringify` |
| --- | --- |
| `12.50` | `12.5` |
| `0.1234567890123456789` | `0.12345678901234568` |
| `1e400` | `null` |

For prices, whole cents (`1250`) or a string (`"12.50"`) avoid most of the trouble. In Python, `json.loads(text, parse_float=Decimal)` reads decimals without rounding.

A changed `12.50` also matters when you sign or hash JSON. The value is the same, but the text and its signature are not. [How JSON minification preserves data](/guides/json-minification) covers that case.

## What our tools do

[JSON Formatter](/json-formatter), [JSON Viewer](/json-viewer), [JSON Minifier](/json-minifier) and [JSON to CSV](/json-to-csv) copy the digits from your input, so you can use them to see what the server really sent. [JSON to TypeScript](/json-to-typescript) shows a notice when a sample contains an integer above the safe limit. [JSON to Java](/json-to-java), [JSON to C#](/json-to-csharp) and [JSON to Go](/json-to-go) choose a wider type as soon as one number in the sample needs it.

The digits also survive a conversion with [JSON to YAML](/json-to-yaml) or [YAML to JSON](/yaml-to-json). The program that reads the new file can still round them. [JSON vs YAML](/guides/json-vs-yaml) lists other values that can change between the two formats.

## References

- [RFC 8259, section 6: Numbers](https://datatracker.ietf.org/doc/html/rfc8259#section-6)
- [MDN: Number.MAX_SAFE_INTEGER](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER)
- [MDN: JSON.parse](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse)
- [Protocol Buffers: ProtoJSON format](https://protobuf.dev/programming-guides/json/)
- [Discord API reference: Snowflakes](https://docs.discord.com/developers/reference)
- [X API: IDs](https://docs.x.com/fundamentals/x-ids)
