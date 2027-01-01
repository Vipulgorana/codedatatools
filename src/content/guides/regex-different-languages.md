---
title: 'Why a regex works in one language but not another'
description: The same patterns tested in JavaScript, Python, Go, PHP and Java, which parts differ, and how one short pattern can freeze a server.
topic: text
datePublished: 2026-12-24
dateModified: 2026-12-26
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [regex-tester]
---

Simple patterns such as `[a-z]+@` behave the same almost everywhere. Named groups, lookbehind, `(?i)` and the meaning of `\d` and `\w` do not. If you copy a pattern from another language, check these first.

To find out what a pattern does in JavaScript, try it on your own text in the [Regex Tester](/regex-tester).

## Will it run?

We ran each pattern in Node.js 22, Python 3.13, Go 1.27, PHP 8.3 and Java 21:

| Pattern | Fails in |
| --- | --- |
| `(?<year>\d{4})` | Python |
| `(?P<year>\d{4})` | JavaScript, Java |
| `(?<=\$)\d+` | Go |
| `(?<=\$\d*)x` | Python, Go, PHP |
| `(?i)abc` | JavaScript |
| `a++b` | JavaScript, Go |
| `(\w)\1` | Go |

In words:

- **Named groups.** Python wants a `P`: `(?P<year>…)`. JavaScript and Java don't allow it. Go and PHP take both.
- **Lookbehind.** Go has none. In Python and PHP the text behind it needs a fixed length, so `\d*` is refused there.
- **Ignoring case.** In JavaScript the `i` goes after the pattern: `/abc/i`.
- **References such as `\1`.** Go leaves them out on purpose, for a reason that comes below.

## It runs, but finds something else

This is worse, because there is no error message.

**`\d` and `\w` in Python include other scripts.** `\d+` finds the Arabic digits `٣٤`, and `\w+` finds `é`. In JavaScript, Go, PHP and Java they stop at `0-9` and `a-z`. If you check a number in Python, write `[0-9]` or add `re.ASCII`.

**`\p{L}` in JavaScript needs the flag `u`.** Without it, `/\p{L}/` looks for the text `p{L}` and never finds a letter. Python's `re` module doesn't know `\p` at all.

**`[[:alpha:]]` works in Go and PHP.** JavaScript, Python and Java read it as a strange set of characters and say nothing. Use `[A-Za-z]`.

**`$` may allow a line break at the end.** In Python, PHP and Java, `^[a-z]+$` accepts `ada` followed by a line break. For checking input, use `\Z` in Python and `\z` in PHP and Java. JavaScript and Go only match at the real end.

## The backslash is eaten before the regex sees it

In a string, `"\d"` and `"\\d"` aren't the same. The language reads the backslash first and the regex gets what is left. That's why patterns look different in the code:

| Language | One digit |
| --- | --- |
| JavaScript | `/\d/` or `new RegExp('\\d')` |
| Python | `r"\d"` |
| Go | `` `\d` `` |
| PHP | `'/\d/'` |
| Java | `"\\d"` |

If a pattern works in a tester but not in your program, print the string and look at the backslashes.

## One pattern that can stop a server

`^(a+)+$` looks harmless. Give it a row of the letter a with a b at the end, and JavaScript tries every way of dividing the row before it gives up:

| Letters | Node.js 22 |
| --- | --- |
| 24 | 0.1 seconds |
| 26 | 0.5 seconds |
| 28 | 1.5 seconds |
| 30 | 5.7 seconds |

Two more letters mean about three to four times the wait. Python showed the same growth. During that time a Node.js server answers nobody. Go checked 100,000 letters in 6 milliseconds, because its engine never goes back. That's also why it has no `\1` and no lookbehind.

The cause is a repetition inside a repetition, both of which can match the same text. Here `^a+$` does the same job. Also limit the length of the input before you test it with a pattern.

## Try it with the engine you'll use

The [Regex Tester](/regex-tester) uses JavaScript, so its results hold for browsers and Node.js. It stops a pattern that takes too long. For another language, run a small test there with three texts: one that must match, one that must not, and an empty one.

## References

- [MDN: Regular expressions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions)
- [Python: re](https://docs.python.org/3/library/re.html)
- [Go: RE2 syntax](https://github.com/google/re2/wiki/Syntax)
- [PHP: PCRE patterns](https://www.php.net/manual/en/reference.pcre.pattern.syntax.php)
- [Java: Pattern](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/regex/Pattern.html)
