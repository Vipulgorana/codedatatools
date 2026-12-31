---
headings:
  definition: 'Reading hex as text'
  steps: How to convert hex to text
  examples: Bytes from a dump and from source code
  options: Direction, separators and bad bytes
definition: |-
  Two hex digits make one byte, and for plain English one byte is one letter: 48 is H and 69 is i. Paste the bytes as your debugger, packet capture or source code shows them, and read the text.

  The other direction works too. If a digit or byte is wrong, the message tells you exactly where.
steps:
  - Paste hex into Hex or text, upload a text file, or click Sample.
  - Keep Direction on Hex to text, or choose Text to hex for the reverse.
  - Read the text next to the bytes.
  - Copy or download the result.
examples:
  - title: Hex bytes separated by spaces
    input: '48 65 6C 6C 6F'
    note: Two hex digits are one byte. The letter case of the digits does not matter.
  - title: Bytes copied from source code
    input: '0x5A, 0x6F, 0xC3, 0xAB'
    note: Prefixes and commas are skipped. The last two bytes together are the letter ë.
options:
  - name: Direction
    description: Hex to text or Text to hex. It is not detected, because words such as "face" are also valid hex.
  - name: Between bytes
    description: Writes a space or nothing between bytes in Text to hex.
  - name: Uppercase hex digits
    description: Writes A to F instead of a to f in Text to hex.
  - name: Invalid bytes
    description: Reports the first invalid byte as an error, or continues and marks invalid bytes with �.
  - name: Update as you type
    description: Edits up to 2 MB are converted as you type.
errorReference:
  - code: BYTES_INVALID_DIGIT
    description: 'A character is not 0 to 9, A to F, a separator or a prefix.'
  - code: BYTES_NO_DIGITS
    description: 'The input consists of separators or prefixes only.'
  - code: BYTES_INCOMPLETE_GROUP
    description: 'A group has an odd number of digits, so one byte is incomplete.'
  - code: BYTES_INVALID_UTF8
    description: 'A byte cannot appear at this position in UTF-8 text.'
  - code: BYTES_REPLACED
    description: 'Warning. The result contains � where bytes were not valid UTF-8.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: OUTPUT_TOO_LARGE
    description: 'The hex result would be larger than 200 MB.'
faq:
  - question: What is the difference between hex to text and hex to ASCII?
    answer: For the bytes 00 to 7F there is none, because UTF-8 and ASCII are the same there. ASCII has no meaning for higher bytes, and this tool reads them as UTF-8.
  - question: Can I convert a hex number to decimal here?
    answer: Not on this page, which reads the digits as bytes of text. The hex number 41 is 65 in decimal, but as text it is the letter A. For the number, use Number Base Converter.
  - question: Why do I see an error for text from an old Windows program?
    answer: It may use a one-byte encoding such as Windows-1252, where é is the single byte E9. In UTF-8 that byte must be followed by others. Replacing invalid bytes shows the rest of the text.
  - question: Should I use hex or Base64 to send binary data as text?
    answer: Base64 is shorter, with 4 characters for every 3 bytes. Hex needs 6 without separators, but people can read and compare it byte by byte.
relatedGuideIds: [garbled-characters, invisible-characters, line-endings-crlf-lf, character-count]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Hex to plain text by hand

The first digit counts sixteens and the second counts ones. `48` is 4 × 16 + 8 = 72, and character number 72 is H. These ranges cover most English text:

| Hex | Characters |
| --- | --- |
| `20` | Space |
| `30` to `39` | 0 to 9 |
| `41` to `5A` | A to Z |
| `61` to `7A` | a to z |
| `0A` | Line break |

A small letter is always hex 20 higher than its capital, so `41` is A and `61` is a. The [ASCII Table](/ascii-table) has all 128. Letters with an accent and emoji take two to four bytes in UTF-8, so they can't be looked up one byte at a time.

## Hex to text in a script

Each of these gives `Hello`:

<pre tabindex="0"><code># Python
bytes.fromhex('48656c6c6f').decode('utf-8')

// Node.js
Buffer.from('48656c6c6f', 'hex').toString('utf8')

# Linux and macOS
echo 48656c6c6f | xxd -r -p</code></pre>

Python also accepts spaces between the bytes. Node.js doesn't: it stops at the first character that is not a hex digit and returns what it has so far, without an error.

## Finding hidden characters

Two strings look the same but don't match? Convert both to hex. A no-break space shows up as `c2 a0` and a zero-width space as `e2 80 8b`, where an ordinary space is just `20`.

## Accepted ways to write hex

`486921`, `48 69 21`, `48:69:21`, `0x48, 0x69` and `\x48\x69` all work, and so do most other separators. If you copy from a hex dump, take only the hex part. The offsets on the left and the text column on the right are not removed.

## Translate hex to English: a worked message

A hexadecimal to plain text translation goes one byte at a time. Here is `54 68 61 6e 6b 20 79 6f 75 21`:

| Hex | `54` | `68` | `61` | `6e` | `6b` | `20` | `79` | `6f` | `75` | `21` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Text | T | h | a | n | k | space | y | o | u | ! |

Hex is not a language, so nothing is translated in meaning: the bytes are only written out as the characters they stand for.

## Hex decoding troubleshooting

**A group has 1 digit.** Some programs drop a leading zero. Write `0A` instead of `A`.

**The first byte is not valid UTF-8.** It may not be text. Data that starts with `89 50 4E 47` is a PNG image, and `FF D8 FF` is a JPEG.

**Every second character is empty.** The data is probably UTF-16, which stores Latin letters with an extra `00` byte.

**`%48%69` is rejected.** That's percent-encoding, which the [URL Decoder](/url-decoder) reads.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The input can be up to `25 MB`, and the hex you get from a text up to `200 MB`. Anything above `128 KiB` is converted in the background, where you can cancel it and where it stops after `2 min`. Nothing you paste is sent to our servers.
