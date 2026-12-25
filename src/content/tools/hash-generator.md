---
headings:
  definition: What is a hash used for?
  steps: How to generate a hash
  examples: Two inputs and their hashes
  options: Algorithm, format and HMAC key
showExampleSizes: false
definition: |-
  A hash is a short fingerprint of some bytes. The same bytes give the same value, and a change of one character gives a completely different one, which makes it a quick way to check that a download or a copy is intact.

  Hash Generator works on text, using its UTF-8 bytes, or on the exact bytes of a file.
steps:
  - Paste text into Text or file, or upload any file.
  - Pick the Algorithm that your checksum was published with.
  - The hash is there as soon as the text is. For a file above 512 KiB, select Generate hash.
  - Compare the result with the published value, or copy it.
examples:
  - title: The text "abc"
    input: 'abc'
    note: 'NIST uses this as its sample message for SHA-256, so you can check the result against the standard.'
  - title: One letter changed
    input: 'abd'
    note: 'Nothing about this value resembles the one above.'
options:
  - name: Algorithm
    description: SHA-256 (default), SHA-384, SHA-512, SHA-1 and MD5. The last two are marked weak and are offered for old checksums. All of them lists the five results together.
  - name: Output format
    description: Lowercase hex, uppercase hex or Base64. They are three ways to write the same bytes.
  - name: Secret key (HMAC)
    description: With a key, the result is an HMAC, which proves that the sender knew the key. Leave it empty for a plain hash.
  - name: Key is
    description: Text, hex or Base64. This is how the characters of the key are turned into bytes.
  - name: Update as you type
    description: Recalculates as you type.
errorReference:
  - code: HASH_WEAK_ALGORITHM
    description: 'Warning. MD5 and SHA-1 are broken: two different files can be made to have the same hash.'
  - code: HASH_INVALID_KEY
    description: 'The secret key does not fit the chosen format, such as an odd number of hex digits.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: INPUT_TOO_LARGE
    description: 'The text or file is larger than 10 MiB.'
faq:
  - question: Can a hash be reversed?
    answer: 'Not by calculation. Short or common inputs can still be found by hashing guesses until one matches, so a hashed phone number or password is not hidden.'
  - question: Can I store passwords with these hashes?
    answer: 'No. They are designed to be fast, which helps someone who is guessing. Use a password hash such as Argon2id or bcrypt in your application.'
  - question: Does a matching checksum prove a download is safe?
    answer: 'It shows that the file is the one the publisher hashed. If an attacker controls the page, they can change both the file and the checksum. A signature is stronger.'
  - question: Is there an HMAC option?
    answer: 'Yes. Type the key under Secret key (HMAC). To check a webhook, paste the raw request body, choose the algorithm that the sender names and compare the result with the signature header.'
relatedGuideIds: [verify-file-checksum, md5-sha1-sha256, bcrypt-72-bytes]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Comparing with a command line

These commands print the same SHA-256 value as a file upload here:

<pre tabindex="0"><code>sha256sum file.zip
shasum -a 256 file.zip
certutil -hashfile file.zip SHA256</code></pre>

For a Subresource Integrity attribute, choose SHA-384 and Base64, then write `sha384-` in front.

| Algorithm | Length in hex |
| --- | --- |
| MD5 | 32 |
| SHA-1 | 40 |
| SHA-256 | 64 |
| SHA-384 | 96 |
| SHA-512 | 128 |

## Hash mismatch troubleshooting

**Your result differs from `echo text | sha256sum`.** `echo` adds a line break. Use `printf 'text'` instead, or add an empty line here.

**Pasted text and the file disagree.** The editor turns Windows CRLF into LF. Upload the file.

**An HMAC does not match.** Check whether the key is meant as text, hex or Base64. A single space or line break in the message also changes the result.

**Nothing matches at all.** Check the algorithm and the format before suspecting the file.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `512 KiB` |

An empty file can be hashed, but an empty text box cannot. The hash is computed in your browser, and neither the text, the file nor the key is sent to our servers. Your browser remembers the algorithm and the formats, but not the key.
