---
title: 'JSON vs YAML: differences and when to use each'
description: Compare JSON and YAML with the same data in both, see which values YAML reads differently than you expect, and decide which format fits your file.
topic: data
datePublished: 2026-12-23
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
relatedToolIds: [json-to-yaml, yaml-to-json, yaml-formatter, yaml-validator, json-formatter]
---

Use JSON when programs write and read the data, such as in an API. Use YAML when people edit the file by hand, such as a CI pipeline or a Kubernetes manifest. Both describe the same things: objects, lists, strings, numbers, booleans and null.

If you have one and need the other, there is [JSON to YAML](/json-to-yaml) and [YAML to JSON](/yaml-to-json).

## The same data in both

JSON:

```json
{
  "service": "billing",
  "replicas": 2,
  "ports": [8080, 9090],
  "debug": false
}
```

YAML:

```yaml
# scaled up before month end
service: billing
replicas: 2
ports:
  - 8080
  - 9090
debug: false
```

YAML uses indentation where JSON uses braces and brackets, and it allows the comment on the first line.

## Main differences

| Topic | JSON | YAML |
| --- | --- | --- |
| Comments | No | Yes, after `#` |
| Structure | Braces and brackets | Indentation, or braces and brackets |
| Quotes around strings | Required | Usually optional |
| Several documents in one file | No | Yes, separated by `---` |
| Reusing a block | No | Anchors and aliases |

YAML 1.2 was designed so that a JSON document is also valid YAML. The reverse is not true. Older YAML libraries follow version 1.1 and can differ in small ways.

## Values that change type

Without quotes, YAML guesses the type from the text:

| You write | YAML 1.2 reads | Watch out for |
| --- | --- | --- |
| `version: 1.10` | The number 1.1 | Version numbers |
| `zip: 012` | The number 12 | Postcodes and IDs |
| `country: NO` | The text NO | YAML 1.1 reads it as false |
| `enabled: yes` | The text yes | YAML 1.1 reads it as true |

The fix is the same each time: put quotes around anything that is a label and not a quantity, as in `version: "1.10"`. To see what your own file means, convert it with [YAML to JSON](/yaml-to-json). The quotes in the result show which values are text. The [YAML Validator](/yaml-validator) warns about such values without converting anything.

## Indentation mistakes

In JSON a missing bracket is an error. In YAML a line with the wrong indentation can still be valid and belong to a different parent. Use spaces, because tabs are not allowed for indentation. The [YAML Formatter](/yaml-formatter) finds syntax errors and makes the nesting consistent. Long texts such as scripts have [their own signs, `|` and `>`](/guides/yaml-multiline-strings).

## Which one to choose

- **An API or a message between programs:** JSON. Every language reads it and there is nothing to guess.
- **A configuration file that people edit:** YAML, because comments can explain a setting.
- **The tool already decides:** follow it. GitHub Actions expects YAML and `package.json` must be JSON.
- **Generated files:** JSON. A program does not need comments.

## Converting between them

[JSON to YAML](/json-to-yaml) keeps the value types and quotes strings that would be read as something else. Going the other way, comments are lost and anchors are written out in full, because JSON has neither. Long IDs can also be rounded by other programs on the way, as explained in [why large numbers change in JSON](/guides/large-numbers-in-json).

## References

- [YAML 1.2.2 specification](https://yaml.org/spec/1.2.2/)
- [YAML 1.1 boolean type](https://yaml.org/type/bool.html)
- [RFC 8259: JSON](https://datatracker.ietf.org/doc/html/rfc8259)
- [GitHub Actions: workflow syntax](https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions)
