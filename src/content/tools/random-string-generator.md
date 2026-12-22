---
definition: Generate uniform random strings locally from built-in presets or your own custom alphabet using crypto.getRandomValues() and rejection sampling. Designed for test tokens, verification codes, sample identifiers, and alphanumeric strings, with automatic duplicate removal on custom alphabets and instant bit-entropy estimation.
steps:
  - Pick a preset alphabet (Alphanumeric, URL-safe, Hex, Lowercase, Digits) or choose Custom alphabet.
  - Set Length (1–512 characters) and Count (1–1,000).
  - Click Regenerate Strings and review the computed entropy estimate.
  - Copy single strings, copy all lines, or download as plain text.
examples:
  - title: 32-character Base64URL token batch
    input: 'preset=base64url length=32 count=2'
    note: Draws uniformly from 64 URL-safe characters (192.0 bits of entropy per string).
  - title: Lowercase hex identifiers
    input: 'preset=hex length=16 count=3'
    note: Produces 16-char lowercase hexadecimal strings (64.0 bits—suitable for short sample IDs, not cryptographic secrets).
options:
  - name: Character set preset / Custom alphabet
    description: Choose preset character pools or supply a Custom alphabet. Duplicate characters entered in Custom alphabet are automatically deduplicated so every unique symbol carries equal probability.
  - name: Length (1–512) & Count (1–1,000)
    description: Configures output string length and batch size.
errorReference:
  - code: EMPTY_CHARSET
    description: 'Custom character set cannot be empty.'
  - code: RANDOM_STRING_INVALID_LENGTH
    description: 'Length must be an integer between 1 and 512.'
  - code: RANDOM_STRING_INVALID_COUNT
    description: 'Count must be an integer between 1 and 1,000.'
faq:
  - question: Can generated random strings be used as cryptographic keys or API secrets?
    answer: Not unless both length and alphabet provide sufficient entropy (at least 128 bits, and 256 bits for symmetric secrets). Short tokens or small alphabets (such as 8 digits = ~26.6 bits) are flagged with a low-entropy warning and should only be used for test fixtures or display IDs.
  - question: What happens if I type duplicate letters into a custom alphabet?
    answer: Custom alphabets are deduplicated to unique characters before rejection sampling runs, preventing accidental weight skew toward repeated letters.
  - question: Are generated strings stored anywhere?
    answer: No. Output exists only in browser memory and uses no localStorage, cookies, URL state, or network requests.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Producing fixed-length hex, URL-safe, or custom-charset test strings and synthetic identifiers.
- Checking how alphabet size and length affect bit entropy before selecting a token format.

## Common errors and troubleshooting

- **Empty alphabet (`EMPTY_CHARSET`):** Enter at least one character when the **Custom alphabet** preset is selected.
- **Low-entropy warning:** The estimate is below 128 bits. Increase **Length** or choose a larger alphabet if the value must be hard to guess.

## Limits and resource protection

- Runs locally with `crypto.getRandomValues()` rejection sampling (`1–512` length, `1–1,000` count per batch) and zero storage or network transmission.
