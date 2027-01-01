---
title: 'JSONPath differences between programs'
description: The same JSONPath can work in one program and return nothing in another. We ran the same ones in six of them and list the forms that work widely.
topic: data
datePublished: 2026-12-24
dateModified: 2026-12-26
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [jsonpath-tester, json-viewer]
---

JSONPath was in use for 17 years before it became a standard, RFC 9535, in 2024. Every library filled the gaps in its own way. So an expression from one program can fail in another, or worse, return an empty list without an error.

We ran the same expressions in six programs, on this document:

```json
{
  "warehouse": "Rotterdam",
  "shipments": [
    { "id": "S-311", "weight": 12.5 },
    { "id": "S-312", "weight": 48 },
    { "id": "S-313", "weight": 30.2, "note": null }
  ]
}
```

You can follow along in the [JSONPath Tester](/jsonpath-tester), which keeps to the standard. Paste the document and type an expression.

## The last item of a list

This simple question has the most answers. All of them should give `S-313`:

| Program | `$.shipments[-1].id` | What works |
| --- | --- | --- |
| Standard (RFC 9535) | `S-313` | `[-1]` |
| Python, `jsonpath-ng` | `S-313` | `[-1]` |
| JavaScript, `jsonpath-plus` | Nothing | `[-1:]` |
| JavaScript, `jsonpath` | Nothing | `[-1:]` |
| PostgreSQL | Nothing | `[last]` |
| MySQL | Error | `[last]` |
| jq | Other syntax | `.shipments[-1].id` |

Three of them say nothing at all, and your code goes on with an empty result. The slice `[-1:]` is part of the standard and also works in both JavaScript libraries, so it is the best choice there.

You will also see `[(@.length-1)]` in older examples. The JavaScript libraries accept it. The standard and `jsonpath-ng` don't.

## Filters: with or without round brackets

To find shipments over 25 kg, the standard allows both of these:

```text
$.shipments[?@.weight > 25].id
$.shipments[?(@.weight > 25)].id
```

`jsonpath` stops at the first one with an error, and `jsonpath-plus` returns nothing. The second one works in all three libraries that we tried. **Always write the brackets.**

PostgreSQL has its own order, with the question mark outside: `$.shipments[*] ? (@.weight > 25).id`. MySQL has no filters in its paths. Use `JSON_TABLE` and a normal `WHERE` there.

## Does the member exist, or is it true?

`$.shipments[?(@.note)]` asks for shipments with a note. One has a note, but its value is `null`. By the standard, being there is enough, so `S-313` is found, and `jsonpath-ng` agrees. Both JavaScript libraries check whether the value counts as true in JavaScript, and find nothing. The same happens with `0`, `false` and an empty text.

To find notes that are really filled in, write `[?(@.note && @.note != null)]`. With `@.note != null` alone, the standard also returns the shipments that have no note, because "missing" is not the same as `null`.

## Nothing found is not an error

`$.nothing` gives an empty list in every one of them except jq, which prints `null`. A spelling mistake therefore looks like data that isn't there. Before you put an expression into a pipeline or an alert, try it on a document where you know the answer. The [JSONPath Tester](/jsonpath-tester) follows the standard and shows the path of each match.

## The same in jq and JavaScript

`jq` is a language of its own. It selects and also changes data. If you may choose the program, these are the translations:

| JSONPath | jq |
| --- | --- |
| `$.shipments[*].id` | `.shipments[].id` |
| `$.shipments[-1]` | `.shipments[-1]` |
| `$..id` | `.. \| objects \| .id // empty` |
| `$.shipments[?(@.weight > 25)]` | `.shipments[] \| select(.weight > 25)` |

Sums and counts, such as `[.shipments[].weight] | add`, work in jq and not in JSONPath.

In your own JavaScript, `d.shipments.filter(s => s.weight > 25)` or `d.shipments.at(-1)` is usually the better choice. It needs no library, and with types the editor finds spelling mistakes. JSONPath is for places where the expression is a setting, such as a workflow tool or a test file.

## Expressions that travel well

- Write names with a dot, or as `['two words']` if they contain spaces or hyphens.
- Take the last item with `[-1:]`, except in a database.
- Put round brackets around every filter.
- Don't rely on "exists" when a value can be `null`, `0` or `false`.
- Leave out functions such as `length()` and `match()`. They are in the standard, but the two JavaScript libraries that we tried don't know them.

We used `jsonpath-plus`, `jsonpath` and `jsonpath-ng` in their newest versions of December 2026, PostgreSQL through PGlite, MySQL 8.0 and jq 1.7.

## References

- [RFC 9535: JSONPath](https://datatracker.ietf.org/doc/html/rfc9535)
- [PostgreSQL: the SQL/JSON path language](https://www.postgresql.org/docs/current/functions-json.html#FUNCTIONS-SQLJSON-PATH)
- [MySQL: JSON path syntax](https://dev.mysql.com/doc/refman/8.4/en/json.html#json-path-syntax)
- [jq manual](https://jqlang.org/manual/)
