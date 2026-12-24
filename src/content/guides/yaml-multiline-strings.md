---
title: 'YAML multiline strings: when to use | or >'
description: See what the pipe and the angle bracket do to line breaks in YAML, what the minus and plus signs change, and which mistakes break a CI script.
topic: data
datePublished: 2026-12-24
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [yaml-to-json, yaml-formatter, yaml-validator, json-to-yaml]
---

Use `|` when the line breaks matter, as in a script or a certificate. Use `>` when you only want to split a long sentence over several lines. Add a minus, `|-` or `>-`, if there should be no line break at the end.

## The same text, five ways

The text under each sign is the same two lines, `one` and `two`. On the right is what a program receives, with `\n` for a line break.

| You write | The program gets |
| --- | --- |
| `text: \|` | `one\ntwo\n` |
| `text: \|-` | `one\ntwo` |
| `text: >` | `one two\n` |
| `text: >-` | `one two` |
| No sign | `one two` |

```yaml
text: |
  one
  two
```

A plus sign, as in `|+`, keeps the empty lines at the end as well. You will rarely need it.

We ran all examples on this page through PyYAML, Ruby's Psych and our own [YAML to JSON Converter](/yaml-to-json). They agreed on every one.

## The script that runs as one line

This is the mistake that costs the most time in CI files:

```yaml
run: >
  npm ci
  npm test
```

The shell gets `npm ci npm test`, one command. We tried it: npm installed the packages, ignored the rest and ended without an error. The CI job turns green although no test has run. With `|` the shell gets two lines.

## `>` does not fold everything

Two kinds of lines keep their breaks even after `>`:

- **An empty line** becomes one line break. This is how you separate paragraphs.
- **Lines that are indented further** stay as they are.

```yaml
help: >
  Usage:
    run --all
    run --one
  Done.
```

Here nothing is folded, and the program gets four lines. It's handy for lists in a help text, and a surprise when you indent the rest of a long command to make it look nice.

## Errors and odd results

**The first line is indented more than the rest.** YAML takes the indentation from the first line, so a later line that starts further left ends the text and causes an error. Tell it the number of spaces yourself: `|2` means that the text is indented by two, and everything beyond that belongs to the text.

```yaml
code: |2
    return total
  }
```

**A comment ended up in the text.** After `|` and `>`, a `#` is an ordinary character. This is right for shell scripts. To leave a note for the reader, write it above the key or on the line with the sign: `run: | # install and test`.

**Tabs.** A tab can't be used for the indentation. The [YAML Validator](/yaml-validator) names the line.

**A password doesn't match.** `|` adds a line break at the end. If you put a secret or a token in a YAML file that way, the program compares it with an extra `\n`. Use `|-`, or write the value on one line.

## When quotes are better

A text in double quotes may also run over several lines. The lines are joined with a space, and you can write `\n` where you want a break:

```yaml
message: "First line,
  still the first line.\nSecond line."
```

This is useful for a short message with one break in it. For anything longer, `|` is easier to read, and you don't have to escape quotes or backslashes.

## See what the program will get

Paste the YAML into the [YAML to JSON Converter](/yaml-to-json). JSON writes every line break as `\n`, so you can count them. The [YAML Formatter](/yaml-formatter) keeps the sign you chose, and the [JSON to YAML Converter](/json-to-yaml) shows how a text with line breaks can be written.

## References

- [YAML 1.2.2: Block scalar styles](https://yaml.org/spec/1.2.2/#81-block-scalar-styles)
- [YAML 1.2.2: Block chomping indicator](https://yaml.org/spec/1.2.2/#8112-block-chomping-indicator)
- [GitHub Actions: Workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)
