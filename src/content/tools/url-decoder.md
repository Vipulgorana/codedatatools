---
headings:
  definition: What does URL decoding show you?
  steps: How to decode a URL
  examples: Encoded strings and their text
  options: Plus signs and automatic decoding
showExampleSizes: false
definition: |-
  Tracking links and redirect addresses are hard to read with %2F and %3D all through them. URL Decoder turns the codes back into characters so you can see where a link goes and what it carries.

  It does not visit the address.
steps:
  - Paste the URL or query string into Encoded URL or query string.
  - Turn on Treat "+" as space for data sent by an HTML form.
  - Select Decode URL, or press Ctrl+Enter (⌘+Enter on a Mac).
  - Select Parts above the result to see the host, the path and each query parameter in a list.
  - If an escape is broken, jump to the position shown.
examples:
  - title: A search link
    input: 'https://example.com/search?q=caf%C3%A9+au+lait%26more'
    note: 'The bytes become é and the %26 becomes a plain &. The plus signs stay, because the option for them is off.'
  - title: A redirect encoded twice
    input: 'next=%252Fhome%253Ftab%253D2'
    note: 'One pass gives %2F and %3F, and a notice says that the text may be encoded twice.'
options:
  - name: Treat "+" as space
    description: Off by default, because a plus in a path is a real plus. Form submissions use it for a space.
  - name: Parts
    description: Offered when the input is one address or query string. The address is split before it is decoded, so an encoded & stays inside its value.
  - name: Auto-process on input
    description: Off on first visit. Decodes shortly after you stop typing.
errorReference:
  - code: URL_INVALID_PERCENT
    description: 'A "%" character is not followed by two valid hexadecimal digits (0–9, A–F).'
  - code: URL_INVALID_UTF8
    description: 'Contiguous %XX byte sequences do not form valid RFC 3629 UTF-8.'
  - code: URL_DOUBLE_ENCODING_HINT
    description: 'Info: decoded output still contains %XX hex triplets (such as %20 or %3A), indicating the input was likely encoded twice.'
  - code: INPUT_INVALID_UNICODE
    description: 'Input contains an unpaired UTF-16 surrogate code unit.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the application-enforced 20 MiB limit.'
faq:
  - question: Why does my decoded text still contain &?
    answer: 'An encoded %26 was part of a value. After decoding it looks like a separator. Select Parts to see each parameter with its own value.'
  - question: What does "invalid UTF-8" mean?
    answer: 'The escapes do not form UTF-8 text. An older system may have used another encoding, in which é is the single code %E9.'
  - question: Is it safe to decode a suspicious link?
    answer: 'Decoding only reads the text. Nothing is opened. The risk is in visiting the address afterwards.'
  - question: Will a + in a Base64 value survive?
    answer: 'Yes, as long as the + option stays off.'
relatedGuideIds: [url-encoding]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Inspecting a redirect link

Decode once and look for a parameter such as `next`, `url` or `redirect_uri`. **Parts** lists every parameter with a Copy button. If a value still starts with `https%3A`, copy just that value and decode it again. The host after the second decode is where the browser ends up.

Values that are Base64 can then go to the [Base64 Decoder](/base64-decoder). For the reverse step, use the [URL Encoder](/url-encoder).

## URL decoding troubleshooting

**"Invalid percent-escape sequence".** A real percent sign was not written as `%25`, as in `100% sure`.

**"Incomplete percent-escape sequence".** The string was cut off, often by a log with a length limit.

**Spaces still show as `+`.** Turn on the plus option.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `20 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

The string is decoded on your device. It is not uploaded to our servers. Links can contain session tokens, so look before you share one.
