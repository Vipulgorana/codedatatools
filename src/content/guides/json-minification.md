---
title: How JSON minification preserves data
description: Learn which whitespace RFC 8259 JSON minification removes and why lossless token scanning preserves precision, escapes and member order.
topic: data
datePublished: 2026-12-15
dateModified: 2026-12-23
status: published
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
relatedToolIds: [json-minifier, json-formatter]
---

JSON minification reduces payload size by removing insignificant whitespace outside string literals. Under RFC 8259, only four characters count as insignificant whitespace between tokens: space (`U+0020`), horizontal tab (`U+0009`), line feed (`U+000A`) and carriage return (`U+000D`).

## Why `JSON.parse` + `JSON.stringify` loses data

Parsing JSON into JavaScript values and re-serialising it changes several details that matter in APIs, signatures and fixtures:

- **Large integers and precision:** Values outside IEEE 754 safe integer bounds (`±9007199254740991`) are rounded, `-0` becomes `0`, `1.00` becomes `1` and `1e400` turns into `null`. See [why large numbers change in JSON](/guides/large-numbers-in-json).
- **Duplicate keys:** JavaScript objects keep only the last value for repeated keys, silently discarding earlier members.
- **Key ordering and escapes:** Integer-like object keys are reordered before string keys, and escapes like `\/` or `\u00e9` are normalised.

## How a lossless token scanner works

A single-pass scanner walks the input with an explicit container stack, validates RFC 8259 grammar and copies valid strings, numbers, literals and punctuation verbatim while skipping insignificant whitespace between tokens. Because it never converts numbers or builds runtime objects for values, every token arrives in the output untouched.

## References

- [RFC 8259: The JavaScript Object Notation (JSON) Data Interchange Format](https://datatracker.ietf.org/doc/html/rfc8259)
