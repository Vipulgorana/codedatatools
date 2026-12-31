---
headings:
  definition: When do you need a random string?
  steps: How to generate random strings
  examples: Presets and sample output
  options: Alphabet and size
showExampleSizes: false
definition: |-
  Test fixtures, file names, invite codes and sample API keys all need strings that do not follow a pattern. Random String Generator makes up to a thousand at once from a preset or from characters you type.

  How hard a string is to guess depends on both its length and the number of different characters.
steps:
  - Choose a set under Characters, or Custom alphabet and type the characters.
  - Set Length and Count.
  - Select New strings and read the entropy estimate.
  - Copy the list or download it as text.
examples:
  - title: URL-safe tokens
    input: 'preset=base64url length=32 count=2'
    shown: 'URL-safe characters, length 32, two strings'
    note: 'With 64 possible characters, 32 of them give 192 bits. They can go into a path or query without encoding.'
  - title: Short hex identifiers
    input: 'preset=hex length=16 count=3'
    shown: 'Hex characters, length 16, three strings'
    note: '64 bits is enough to tell test records apart, but too little for a secret.'
options:
  - name: Preset or custom alphabet
    description: Alphanumeric, URL-safe, hex, lowercase, digits, or your own characters. A character typed twice counts once.
  - name: Length and count
    description: 1 to 512 characters, and 1 to 1,000 strings.
errorReference:
  - code: EMPTY_CHARSET
    description: 'Enter the characters to choose from.'
  - code: RANDOM_STRING_INVALID_LENGTH
    description: 'The length is not a whole number from 1 to 512.'
  - code: RANDOM_STRING_INVALID_COUNT
    description: 'The count is not a whole number from 1 to 1,000.'
faq:
  - question: Are these UUIDs?
    answer: 'No. A UUID has a fixed layout with version bits. Use the UUID Generator if a system expects one.'
  - question: Can two strings be the same?
    answer: 'It can happen, and it becomes likely when the set is small and the strings are short. Four digits allow only 10,000 values. Enforce uniqueness in your database.'
  - question: How many bits do I need for an API key?
    answer: 'At least 128 bits is a common target. The page shows a warning below that.'
  - question: Why is my repeated letter not more frequent?
    answer: 'Duplicates in a custom alphabet are removed before drawing, so each distinct character has the same chance.'
relatedGuideIds: [password-length, uuid-v4-vs-v7, md5-sha1-sha256]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Picking a preset

| Use | Preset |
| --- | --- |
| Part of a URL | URL-safe |
| Looks like a hash or commit ID | Hex |
| Read aloud or typed by hand | Custom, without look-alikes |
| One-time numeric code for a test | Digits |

For account passwords, use the [Password Generator](/password-generator), which can require several character types.

## A 64 character string, with or without special characters

Set **Length** to 64. The characters you allow decide how strong it is.

| Characters | Count | Bits in 64 characters |
| --- | --- | --- |
| Hex | 16 | 256 |
| Letters and digits | 62 | 381 |
| URL-safe | 64 | 384 |
| Letters, digits and signs | 94 | 419 |

For special characters, choose **Custom alphabet** and type every character you allow, letters and digits included. Leave out quotes, backslashes and spaces if the string goes into a configuration file or a shell command.

On a command line, `openssl rand -hex 32` also gives 64 hex characters.

## Generator troubleshooting

**Low-entropy warning.** The string is easy to guess by trying values. Make it longer or use a larger set.

**Nothing appears with Custom alphabet.** The field is empty. Type at least one character.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Strings are `1` to `512` characters long, in batches of up to `1,000`. They come from `crypto.getRandomValues()` in your browser and are not stored by the page or sent to our servers.
