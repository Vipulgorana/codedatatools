---
title: 'Invisible characters: how to find and remove them'
description: Two texts look the same but don't match, or a copied command fails. See which hidden characters cause it, which ones trim() removes, and how to find them.
topic: text
datePublished: 2026-12-24
dateModified: 2026-12-26
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [invisible-character-detector, invisible-character, hex-to-text, text-diff, remove-duplicate-lines, regex-tester]
---

Text copied from a web page, a PDF, a chat or a word processor can carry characters that you can't see. They make two equal names differ, stop a command or turn a number into an error. To see them, convert the text to hex: an ordinary space is `20`, and anything else in its place is the culprit.

The quickest check is the [Invisible Character Detector](/invisible-character-detector). Paste the text, and it lists each hidden character with its place.

## The usual suspects

| Character | Bytes in UTF-8 | Removed by `trim()` |
| --- | --- | --- |
| No-break space | `c2 a0` | Yes |
| Narrow no-break space | `e2 80 af` | Yes |
| Byte order mark | `ef bb bf` | Yes |
| Zero-width space | `e2 80 8b` | No |
| Zero-width joiner | `e2 80 8d` | No |
| Word joiner | `e2 81 a0` | No |
| Soft hyphen | `c2 ad` | No |
| Left-to-right mark | `e2 80 8e` | No |

The third column is for JavaScript. Python's `strip()` does the same, except that it leaves the byte order mark in place. So a value can pass your cleanup and still be wrong.

No-break spaces come from web pages, where `&nbsp;` keeps two words on one line, and from Word. Zero-width spaces tell a browser where it may break a long word. The left-to-right mark is common in text copied from contact lists and from apps that also support Arabic or Hebrew.

## What they do

We put one hidden character into a few ordinary lines:

- **Bash.** `ls -la` with a no-break space ends with `$'ls\302\240-la': command not found`. The two numbers are the bytes `c2 a0`, written in octal.
- **Python.** A zero-width space after a variable name gives `SyntaxError: invalid non-printable character U+200B`. That's the most helpful message of all.
- **JavaScript.** The same mistake gives only `Invalid or unexpected token`. A no-break space in the code causes no error at all.
- **JSON.** Both are refused outside of strings. Inside a string they are allowed and stay in your data.
- **MySQL 8.0.** A query with a no-break space after `SELECT` is a syntax error. When comparing text, the default collation ignores a zero-width space, so `'a'` and `'a'` with one behind it are equal in the database, but not in your program.

## Find them

**A whole text.** The [Invisible Character Detector](/invisible-character-detector) lists every hidden character with its place and gives you a clean copy. If you need one on purpose, for a test or an empty name, [Invisible Character](/invisible-character) has them to copy.

**One word or line.** Paste it into the [Hex to Text Converter](/hex-to-text) and choose **Text to hex**. `61 64 61` is the word ada. `61 64 61 e2 80 8b` has something behind it.

**Two versions of a text.** The [Text Diff](/text-diff) marks a line as changed even if both sides look the same. That's a sure sign.

**A file.** This command prints every line that has one of them, with its number (GNU grep, so on Linux):

```sh
grep -nP '[\x{00A0}\x{00AD}\x{200B}-\x{200F}\x{202A}-\x{202F}\x{2060}\x{FEFF}]' file.txt
```

Visual Studio Code draws a box around many invisible characters by default.

## Remove them, but not all of them

Turn special spaces into ordinary ones first, then delete the rest:

```js
const clean = text
  .replace(/[\u00A0\u202F]/g, ' ')
  .replace(/[\u00AD\u200B\u200E\u200F\u2060\uFEFF]/g, '');
```

You can try both patterns in the [Regex Tester](/regex-tester) before you run them on real data.

The zero-width joiner (`\u200D`) isn't in the list on purpose. It holds emoji together: without it, 👩‍💻 falls apart into 👩💻. Persian and several Indian languages need it, or its sibling `\u200C`, for correct spelling. Remove these two only from values that can't contain such text, for example order numbers.

The marks for writing direction matter as well if your users write Arabic or Hebrew. Clean codes, email addresses and numbers strictly, and leave names and messages alone.

## A list with doubles that aren't doubles

If `ada@example.com` stays in a list twice after you removed duplicates, one copy probably has a hidden character. Clean the list with the two patterns above and run [Remove Duplicate Lines](/remove-duplicate-lines) again.

## References

- [Unicode: General punctuation, U+2000 to U+206F](https://www.unicode.org/charts/PDF/U2000.pdf)
- [MDN: String.prototype.trim()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/trim)
- [Python: str.strip()](https://docs.python.org/3/library/stdtypes.html#str.strip)
- [MySQL: Unicode character sets](https://dev.mysql.com/doc/refman/8.4/en/charset-unicode-sets.html)
