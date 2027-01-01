---
title: 'Why character counts differ from place to place'
description: One emoji can be 1, 2, 5, 8 or 18 characters long. See what browsers, databases, SMS and X count, and how to keep a text inside a limit.
topic: text
datePublished: 2026-12-24
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds:
  - word-counter
  - hex-to-text
  - text-repeater
  - lorem-ipsum-generator
---

For plain English text, every program counts the same. The numbers drift apart with accents, emoji and many Asian languages, because "character" can mean four different things. Find out which one your limit uses before you trust a counter.

## Four ways to count one emoji

A family emoji looks like one character. Inside it are three people and two invisible joiners:

| What is counted | 👍 | 👨‍👩‍👧 | Who counts this way |
| --- | --- | --- | --- |
| What you see | 1 | 1 | People, Swift, our counter |
| Code points | 1 | 5 | Python, MySQL, PostgreSQL |
| UTF-16 units | 2 | 8 | JavaScript, Java, form fields |
| UTF-8 bytes | 4 | 18 | Files, Go's `len`, many APIs |

Letters are not safe either. `é` is one code point and two bytes. It can also be stored as an `e` with a separate accent, which looks the same and makes two code points and three bytes. Hindi does this all the time: `नमस्ते` is three visible characters and six code points.

The [Word Counter](/word-counter) shows the visible characters and the UTF-8 bytes next to each other.

## A form field can cut an emoji in half

`maxlength` in HTML counts UTF-16 units. We put the family emoji into a field with `maxlength="10"` again and again. The field accepted one family, which takes 8, and then only the man of the second one, because he fits into the 2 that are left:

```text
👨‍👩‍👧👨
```

If the limit is about what people see, count in your script:

```js
const count = [...new Intl.Segmenter('en').segment(text)].length;
```

## Databases

`VARCHAR(4)` in MySQL and PostgreSQL means four code points. Four thumbs up fit into it, although they take 16 bytes. One family emoji does not. MySQL refused it with `Data too long for column`.

In MySQL, the functions have confusing names. `LENGTH()` counts bytes and `CHAR_LENGTH()` counts code points. PostgreSQL has `octet_length()` for bytes, and its `length()` counts code points.

A server that checks the length in Python and a page that checks it in JavaScript will disagree about the same text. Decide on one rule, and let the server have the last word.

## Text messages: one character can double the price

An SMS holds 160 characters if all of them are in the old GSM alphabet. A single character from outside makes the phone switch the whole message to another encoding, and then only 70 fit:

| Message | One SMS | Each part of a longer one |
| --- | --- | --- |
| GSM alphabet only | 160 | 153 |
| With one other character | 70 | 67 |

An emoji does this, and so does a curly apostrophe (’) that a word processor put in. A text of 150 characters with a straight apostrophe is one message. With a curly one it is three. The euro sign and brackets such as `[` and `{` stay in the GSM alphabet but count as two.

If you send many messages, look for such characters first. [How to find invisible and unusual characters](/guides/invisible-characters) shows the way.

## Posts on X

A post has room for 280, by a rule of its own. Latin letters count as 1. Chinese, Japanese and Korean characters count as 2, and so does every emoji, even a family. Each link counts as 23, whatever its length, so there is no point in shortening links for this reason.

## How to stay inside a limit

1. Look up what the limit counts. In the documentation of an API, "bytes" and "characters" are not the same thing.
2. Count with the same rule. If you can't find it, count UTF-8 bytes. That is the largest of the four numbers, so you are safe.
3. Leave some room if names or messages from users go into the text.
4. When you shorten a text in code, cut between visible characters. `text.slice(0, 10)` can leave half an emoji, which is shown as �.

## References

- [Unicode: text segmentation (UAX #29)](https://unicode.org/reports/tr29/)
- [HTML Standard: the maxlength attribute](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#limiting-user-input-length:-the-maxlength-attribute)
- [MDN: Intl.Segmenter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter)
- [MySQL: string functions](https://dev.mysql.com/doc/refman/8.4/en/string-functions.html)
- [AWS: SMS character limits](https://docs.aws.amazon.com/sms-voice/latest/userguide/sms-limitations-character.html)
- [X: counting characters](https://docs.x.com/fundamentals/counting-characters)
