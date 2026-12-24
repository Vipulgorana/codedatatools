---
headings:
  definition: What is Base64 encoding for?
  steps: How to encode text or a file
  examples: Base64 encoding examples
  options: Choosing the alphabet, padding and line length
definition: |-
  Base64 writes any data using only letters, digits and two symbols. That lets binary files or text with special characters pass through places that accept plain text, such as an HTTP header, a JSON field or an email.

  This encoder takes text, which it converts to UTF-8 first, or a file, which it reads byte for byte. Anyone can decode the result without a key, so Base64 does not protect a password or token.
steps:
  - Type or paste into Input text or file. To encode a file of any type, use Upload or drop it on the editor.
  - Choose Standard or URL-safe next to Alphabet. Set the padding and line wrapping if you need them.
  - Select Encode Base64, or press Ctrl+Enter (⌘+Enter on a Mac).
  - Copy the Base64 text, or download it as a .txt file.
examples:
  - title: Credentials for an HTTP Basic header
    input: 'reports-api:s3cret-demo'
    note: 'Put the result after "Authorization: Basic". The server decodes it back to the same user name and password, which is why Basic authentication needs HTTPS.'
  - title: Text with accents and an emoji
    input: 'Señal débil 📶'
    note: 'The text has 13 visible characters but 18 bytes in UTF-8, and Base64 works on the bytes. The built-in btoa() function in browsers throws an error for this input because of the emoji.'
options:
  - name: 'Alphabet: Standard (default)'
    description: Uses + and / as the last two symbols. Data URIs, HTTP Basic authentication, PEM files and email expect this form.
  - name: 'Alphabet: URL-safe'
    description: Uses - and _ instead, so the value can go into a URL or file name. JSON Web Tokens use this form without padding.
  - name: 'Include "=" padding (on by default)'
    description: Fills the last group up to four characters. Turn it off only if the receiving system asks for unpadded Base64.
  - name: Wrap at 76 characters (off by default)
    description: Adds a line break after every 76 characters, as MIME email does. Leave it off for JSON, headers and data URIs.
  - name: Auto-process on input (off by default)
    description: Encodes shortly after you stop typing, for text up to 512 KiB.
errorReference:
  - code: INPUT_INVALID_UNICODE
    description: 'Text input contains an unpaired UTF-16 surrogate code unit that cannot be represented in valid UTF-8.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB Base64 Encoder limit (preventing Base64 expansion above 20 MiB).'
  - code: OUTPUT_TOO_LARGE
    description: 'Encoded output would exceed the 20 MiB output cap.'
faq:
  - question: Is Base64 a form of encryption?
    answer: 'No. There is no key, and any decoder can reverse it. Encrypt the data first if it has to stay secret, and use Base64 only to carry the encrypted bytes.'
  - question: How much larger does a file get?
    answer: 'About one third. Every 3 bytes become 4 characters, so 300 KB turns into 400 KB. Line breaks at 76 characters add a little more.'
  - question: Why does my result end with one or two equals signs?
    answer: 'They are padding. Base64 works in groups of 3 bytes. When 1 byte is left over the result ends in ==, when 2 bytes are left over it ends in =, and otherwise there is none.'
  - question: Does the encoder change my file before encoding it?
    answer: 'No. An uploaded file is read as raw bytes, including any byte order mark and Windows line endings. Text pasted into the editor is different, because the editor uses a single line feed for each line break.'
  - question: Can I put the result into an img tag?
    answer: 'It also needs a prefix with the image type, such as data:image/png;base64, and Image to Base64 adds that for you.'
relatedGuideIds:
  - base64-is-not-encryption
  - jwt-base64url
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Standard or URL-safe?

The two alphabets differ in only two characters. `+` can turn into a space in a query string, and `/` separates folders in a path. The URL-safe form in [RFC 4648, section 5](https://www.rfc-editor.org/rfc/rfc4648#section-5) replaces both.

| Input | Standard | URL-safe, no padding |
| --- | --- | --- |
| `>>>???` | `Pj4+Pz8/` | `Pj4-Pz8_` |
| `a` | `YQ==` | `YQ` |

Use the form that the receiving system documents. Many decoders accept only one of them.

For images, [Image to Base64](/image-to-base64) builds the complete data URI, HTML tag or CSS rule. To escape characters in a link, use the [URL Encoder](/url-encoder) instead, because Base64 is not a replacement for percent-encoding.

## Troubleshooting: the result is not what a system expects

### A hidden line break at the end

A line feed is data, so it changes the result. This is the most common reason for a different value from a terminal:

| Text | Base64 |
| --- | --- |
| `user:pass` | `dXNlcjpwYXNz` |
| `user:pass` and a line break | `dXNlcjpwYXNzCg==` |

`echo` adds that line break. In a shell, use `printf 'user:pass' | base64`. In this tool, check that the cursor cannot move below the last line of your text.

### A Kubernetes secret does not work

Values under `data:` in a Secret must be Base64, and a trailing line break ends up in the password. Encode the value without it, or write the plain text under `stringData:` and let Kubernetes do the encoding.

### The value is rejected in a JWT or URL

Switch the alphabet to URL-safe and turn padding off. To see what a token contains, use the [JWT Decoder](/jwt-decoder).

### Accents come back as strange symbols

The other side probably decoded the bytes as Latin-1 instead of UTF-8. The Base64 text itself is correct. Check it with the [Base64 Decoder](/base64-decoder), which reads UTF-8.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB`. Copy and Download still give you everything |

Input above `128 KiB` is encoded in a background thread that stops after `30 s`.

Files are read in your browser and are not uploaded to our servers. If you encode real credentials, remember that the result in your clipboard is as sensitive as the original.
