---
definition: Calculate the SHA-256, SHA-384, SHA-512, SHA-1 or MD5 hash of text or a file in your browser. Hash Generator hashes the UTF-8 bytes of text and the exact bytes of an uploaded file, so the result can be compared with a published checksum or a command such as sha256sum.
steps:
  - Paste text into Input text or file, upload or drop any file, or click Sample.
  - Pick an Algorithm in the toolbar, or under Options on smaller screens. SHA-256 is the default.
  - Click Generate Hash or press Ctrl/⌘+Enter.
  - Copy the hash, or download it as a text file.
examples:
  - title: SHA-256 of the test text "abc"
    input: 'abc'
    note: This is the example message NIST uses for SHA-256, so you can compare the result with the published value.
  - title: One different letter
    input: 'abd'
    note: Changing a single letter gives an unrelated hash.
options:
  - name: Algorithm
    description: SHA-256, SHA-384 and SHA-512 are current standards. SHA-1 and MD5 are marked weak and are here for matching older checksums.
  - name: Output format
    description: Lowercase hex, uppercase hex or Base64. All three represent the same bytes.
  - name: Auto-process on input
    description: Off on first visit. Recalculates after edits to text up to 512 KiB.
errorReference:
  - code: HASH_WEAK_ALGORITHM
    description: 'Warning. MD5 and SHA-1 are broken: two different files can be made to have the same hash.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains an unpaired UTF-16 surrogate, which has no UTF-8 form.'
  - code: INPUT_TOO_LARGE
    description: 'The text or file is larger than 10 MiB.'
faq:
  - question: Can a hash be turned back into the original text?
    answer: Not by reversing it, because a hash has a fixed length and discards the input. Short or common inputs can still be found by hashing many guesses and comparing the results, so hashing does not hide a password or phone number.
  - question: Should I use this to store passwords?
    answer: No. These algorithms are fast, which helps an attacker try billions of guesses. Use a slow password hash with a salt, such as Argon2id or bcrypt, in your application.
  - question: Which algorithm should I choose?
    answer: Use the one your checksum was published with. If you are free to choose, use SHA-256. Use SHA-1 or MD5 only when an older system gives you nothing else.
  - question: Is an uploaded file changed before it is hashed?
    answer: No. The raw bytes are hashed, including any byte order mark and the original line endings.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Checking a small download against the SHA-256 checksum on its release page.
- Creating a Base64 SHA-384 value for a Subresource Integrity attribute. Add the `sha384-` prefix yourself.
- Confirming that two copies of a configuration file are identical without reading them side by side.

## Hash lengths

| Algorithm | Hex length | Status |
| --- | --- | --- |
| MD5 | 32 | Broken for security |
| SHA-1 | 40 | Broken for security |
| SHA-256 | 64 | Current |
| SHA-384 | 96 | Current |
| SHA-512 | 128 | Current |

## Common errors and troubleshooting

- **The hash differs from `echo text | sha256sum`:** `echo` adds a line break at the end. Use `printf 'text' | sha256sum`, or add an empty line to the input here.
- **The hash of pasted text differs from the file:** Pasted text always uses LF line endings, while a file from Windows may use CRLF. Upload the file to hash its real bytes.
- **The checksum looks the same but does not match:** Compare the algorithm and format first. Hex can be in either letter case, and Base64 looks completely different.

## Limits and resource protection

- Text and files up to `10 MiB` are hashed in browser memory, and in a Web Worker above `128 KiB` with **Cancel** and a `30 s` timeout.
- An empty file can be hashed, but an empty text box cannot.
- This is not a tool for secret keys. It has no HMAC mode, and its running time is not constant.
