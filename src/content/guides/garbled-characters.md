---
title: 'Why text shows â€™ or Ã© and how to fix it'
description: Find out which characters are behind â€™, Ã© and �, whether the text can still be saved, and how to repair a web page, a CSV file or a MySQL table.
topic: text
datePublished: 2026-12-24
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds:
  - hex-to-text
  - binary-translator
  - csv-to-json
  - json-to-csv
  - ascii-table
---

The text was saved as UTF-8 and then read as Windows-1252, an older encoding with one byte for each character. The letter é takes two bytes in UTF-8, so it comes out as two characters: `Ã©`. The bytes are usually still fine. Read them as UTF-8 and the text is back.

## What did it say before?

| You see | It was |
| --- | --- |
| `â€™` | ’ (apostrophe) |
| `â€œ` | “ (opening quote) |
| `â€“` | – (dash) |
| `â€¦` | … |
| `â‚¬` | € |
| `Ã©` | é |
| `Ã¼` | ü |
| `Ã±` | ñ |
| `Â°` | ° |
| `Â` before a space | A no-break space |
| `ðŸ˜€` | 😀 |

If you see `√©` in place of é, the text was read as Mac Roman, the encoding of old Macs.

The black diamond `�` is a different case. A program met bytes that it couldn't read as UTF-8 and put this sign in their place. If the file was saved like that, the original letters are gone, and you need an older copy.

## Is the text damaged, or only shown wrong?

This decides what to do next. Copy one broken word, paste it into the [Hex to Text Converter](/hex-to-text) and choose **Text to hex**. Compare the result with the bytes in the file or database:

- The source has `c3 a9` where you see `Ã©`. The data is correct, and the program that shows it uses the wrong encoding.
- The source has `c3 83 c2 a9`. The wrong text was saved again as UTF-8, so the data itself needs a repair.

In a terminal, `xxd names.txt | head` shows the bytes of a file.

## A web page

A page has to say that it is UTF-8. We put the same line of text on a small test server and opened it in Chromium 159:

| How the page was sent | What Chromium showed |
| --- | --- |
| No encoding named | `CafÃ© â€“ itâ€™s 5 â‚¬` |
| `charset=utf-8` in the header | Café – it’s 5 € |
| `charset=iso-8859-1` in the header, UTF-8 in the page | `CafÃ© â€“ itâ€™s 5 â‚¬` |
| The first file, opened from disk | Café – it’s 5 € |

The last two lines explain many confusing cases. The header of the server wins over the `meta` tag. And a file that looks right when you double-click it can still break on the server, because the browser guesses the encoding of local files.

Put this at the top of the `head`, within the first 1,024 bytes of the page:

```html
<meta charset="utf-8">
```

Then check that the server sends `Content-Type: text/html; charset=utf-8`, or no encoding at all.

## A CSV file in Excel

Excel often reads a CSV file as Windows-1252 when you double-click it. Open it with **Data → From Text/CSV** and choose **65001: Unicode (UTF-8)** as the file origin. If you write the file yourself, start it with a byte order mark (the bytes `EF BB BF`). Excel then recognizes UTF-8, though some other programs will show the mark as part of the first column name.

## A MySQL table

This happens when a program sends UTF-8 while its connection is set to `latin1`. We did that on purpose in MySQL 8.0, and `Café – €` was stored as `CafÃ© â€“ â‚¬`. This query shows what a repair would give:

```sql
SELECT name,
       CONVERT(CAST(CONVERT(name USING latin1) AS BINARY) USING utf8mb4) AS repaired
FROM customers;
```

It returned the right text for the broken row. For a row that had been correct all along it returned `NULL`, so never run it as an `UPDATE` on the whole table. Make a backup, correct only the rows you have checked, and set the connection to `utf8mb4` first. Otherwise new rows will break again.

## A text in Python

```python
broken = "CafÃ© â€“ itâ€™s 5 â‚¬"
print(broken.encode("cp1252").decode("utf-8"))  # Café – it’s 5 €
```

This undoes one round. Text that went wrong twice looks like `CafÃƒÂ©` and needs the line twice. The closing quote ” is a problem, because one of its bytes has no character in Python's `cp1252`, so part of it may be lost already.

## References

- [WHATWG: Encoding standard](https://encoding.spec.whatwg.org/)
- [HTML standard: Specifying the document's character encoding](https://html.spec.whatwg.org/multipage/semantics.html#charset)
- [MySQL: Connection character sets](https://dev.mysql.com/doc/refman/8.4/en/charset-connection.html)
- [Python: Standard encodings](https://docs.python.org/3/library/codecs.html#standard-encodings)
