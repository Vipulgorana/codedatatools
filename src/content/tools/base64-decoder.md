---
headings:
  definition: What comes out of a Base64 string?
  steps: How to decode Base64
  examples: Encoded values and their content
  options: Decoding options
showExampleSizes: false
definition: |-
  Base64 writes bytes as letters, digits and two symbols. Base64 Decoder turns them back into the original bytes and shows them as text when they are valid UTF-8.

  If they are not, for example an image or a ZIP file, you get the byte count and a download instead of a screen of symbols.
steps:
  - Paste the value into Input Base64, or upload a .b64 or .txt file.
  - For a value wrapped over several lines, turn on Ignore whitespace.
  - Read the text as it appears. Input above 512 KiB waits until you select Decode Base64.
  - Copy the text, or download the bytes.
examples:
  - title: A small JSON value
    input: 'eyJ1c2VyIjoiYWRhIiwicm9sZSI6ImVkaXRvciJ9'
    note: 'Base64 often wraps JSON, for instance in cursors and configuration values. Anyone can read it this way.'
  - title: The URL-safe alphabet without padding
    input: 'PDw_Pz8-Pg'
    note: 'The _ and - characters mark Base64URL. The missing = at the end is accepted while auto-detect is on.'
options:
  - name: Detect URL-safe
    description: On by default. Accepts - and _ and a missing = at the end.
  - name: Ignore whitespace
    description: Off by default. Skips spaces and line breaks, such as in email attachments.
  - name: Update as you type
    description: Decodes shortly after you stop typing.
errorReference:
  - code: BASE64_EMPTY_INPUT
    description: 'There is nothing to decode.'
  - code: BASE64_WHITESPACE_NOT_ALLOWED
    description: 'There is a space or line break in the text. Turn on Ignore whitespace.'
  - code: BASE64_INVALID_CHARACTER
    description: 'A character is not part of Base64. The message shows which one.'
  - code: BASE64_MIXED_ALPHABET
    description: 'The text uses both + or / and - or _. One value has only one of these pairs.'
  - code: BASE64_INVALID_PADDING
    description: 'There are too many = signs, or they stand in the wrong place.'
  - code: BASE64_MISSING_PADDING
    description: 'The = signs at the end are missing. With Detect URL-safe on, that is accepted.'
  - code: BASE64_INVALID_LENGTH
    description: 'One character is left over at the end, so part of the text is missing.'
  - code: BASE64_NON_CANONICAL_PADDING
    description: 'Warning. The last character contains extra bits that carry no data. They were ignored.'
  - code: BASE64_BINARY_OUTPUT
    description: 'Info. The result is a file and not text, so there is no preview. Use Download to save it.'
  - code: OUTPUT_TOO_LARGE
    description: 'The result would be larger than 20 MiB.'
faq:
  - question: Is Base64 encryption?
    answer: 'No. It has no key. A password in an HTTP Basic header is readable by anyone who sees the header.'
  - question: How do I decode a data URI?
    answer: 'Remove everything up to and including the comma, or use Base64 to Image if it holds a picture.'
  - question: Why is my result a download instead of text?
    answer: 'The bytes are not valid UTF-8. They may be a file, compressed or encrypted data, or text in an older encoding.'
  - question: Does it keep my line endings?
    answer: 'Yes. The bytes are decoded as they are, including any carriage returns that were in the original.'
relatedGuideIds:
  - base64-is-not-encryption
  - jwt-base64url
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Recognizing what you decoded

| The Base64 starts with | It is probably |
| --- | --- |
| `eyJ` | JSON, such as a JWT header |
| `iVBORw0KGgo` | A PNG image |
| `JVBERi0` | A PDF |
| `UEsDB` | A ZIP or Office file |

For a three-part token, use the [JWT Decoder](/jwt-decoder). To make Base64 from text or a file, use the [Base64 Encoder](/base64-encoder).

## Decoding troubleshooting

**"There is a space or line break in the Base64."** Turn on **Ignore whitespace** for wrapped values. If you pasted `Basic dXNl…`, remove the word `Basic` first.

**"One character is left over at the end."** Characters were lost in copying. `Zg=` should be `Zg==`, and `Z` alone is not a value at all.

**Mixed alphabets.** A value uses either `+ /` or `- _`. Both together usually means two values were joined.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `20 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

The value is decoded in your browser and is not sent to our servers. Decoded bytes are never run or shown as a page.
