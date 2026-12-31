---
title: Why JWTs use Base64URL and what can go wrong
description: See why JWTs use Base64URL and not plain Base64, why decoding works for one token and fails for the next, and how to decode one in JavaScript or Python.
topic: security
datePublished: 2026-12-23
dateModified: 2026-12-26
status: published
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
relatedToolIds: [jwt-decoder, jwt-encoder, base64-decoder, base64-encoder]
---

A JWT has to fit into an HTTP header or a web address without being changed on the way. Plain Base64 uses `+`, `/` and `=`, which have a meaning of their own in a URL. Base64URL replaces the first two and drops the third.

Most trouble comes from giving a token to a decoder made for plain Base64. It works for many tokens and then fails for one, because not every token contains the characters that differ.

The [JWT Decoder](/jwt-decoder) reads Base64URL. If a token fails somewhere else, paste it there to see its header and claims.

## Base64 and Base64URL compared

| Detail | Base64 | Base64URL in a JWT |
| --- | --- | --- |
| Character 62 | `+` | `-` |
| Character 63 | `/` | `_` |
| Padding at the end | `=` or `==` | None |

The other 62 characters are the same. Here is `{"name":"Zoë","role":"editor"}` in both:

```text
eyJuYW1lIjoiWm/DqyIsInJvbGUiOiJlZGl0b3IifQ==
eyJuYW1lIjoiWm_DqyIsInJvbGUiOiJlZGl0b3IifQ
```

In a query string, a server reads `+` as a space. A `/` starts a new part of a path, and `=` separates a name from its value. A token in plain Base64 would need [URL encoding](/guides/url-encoding) each time, and one program that forgets it breaks the token. The dot is in neither alphabet, so it can safely separate the three parts.

## Why most tokens start with eyJ

The header is a JSON object, so it normally begins with a brace, a quote and a letter, as in `{"alg"`. In Base64 that always gives `eyJ`. This makes a token easy to spot in a log file. The payload is JSON too, so the second part usually starts the same way.

## What can go wrong

### It works for one token and fails for another

In plain English text only `?`, `>` and `~` can produce a `-` or `_`, and only at every third position. An accented letter or an emoji can do it too. A test user called Ada decodes without trouble, and then Zoë signs in:

```js
atob('eyJuYW1lIjoiWm_DqyIsInJvbGUiOiJlZGl0b3IifQ');
// InvalidCharacterError
```

Put `+` and `/` back before you decode, or use a function that knows Base64URL. Test with a name that is not plain English.

### Incorrect padding

Python needs the `=` signs that a JWT leaves out, and stops with `Incorrect padding`. The length of the part tells you how many are missing:

| Length divided by 4 leaves | Add |
| --- | --- |
| 0 | Nothing |
| 2 | `==` |
| 3 | `=` |
| 1 | Nothing helps, the text was cut off |

Python has a second trap. `base64.b64decode` skips characters it does not know, such as `_`, so the error talks about padding or length when the alphabet is the problem.

### Names look like ZoÃ«

`atob` returns one character per byte, but the JSON in a token is UTF-8, where `ë` takes two bytes. Turn the result into bytes and read them with `TextDecoder`, as shown below.

### The signature stops matching

The signature covers the encoded text, not the JSON inside it. If you decode a payload, tidy it up and encode it again, one extra space is enough to change that text:

| JSON | Encoded |
| --- | --- |
| `{"sub":"42"}` | `eyJzdWIiOiI0MiJ9` |
| `{"sub": "42"}` | `eyJzdWIiOiAiNDIifQ` |

Verify the token exactly as you received it, and never rebuild it from the decoded values.

### A token you signed by hand is rejected

Command line tools usually print a signature in hexadecimal or plain Base64. A JWT needs the raw signature bytes in Base64URL. About three out of four HS256 signatures contain a `-` or `_`, so this mistake can also come and go.

## Decode a part correctly

In a browser:

```js
function decodePart(part) {
  const base64 = part.replaceAll('-', '+').replaceAll('_', '/');
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

const [header, payload] = token.split('.');
decodePart(payload);
```

`atob` accepts missing padding, so there is nothing to add. In Chrome 140, Firefox 133, Safari 18.2 and later versions, `Uint8Array.fromBase64(part, { alphabet: 'base64url' })` gives you the bytes in one step.

In Node.js:

```js
JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
```

In Python:

```python
import base64, json

padded = part + "=" * (-len(part) % 4)
json.loads(base64.urlsafe_b64decode(padded))
```

To look at one token, paste it into the [JWT Decoder](/jwt-decoder). For a single part, the [Base64 Decoder](/base64-decoder) reads both alphabets and does not need the padding that a JWT leaves out.

## Decoding is not checking

None of this code tells you that a token is genuine. Anyone can write a payload and encode it. Before a server trusts a claim, it has to verify the signature with a maintained JWT library, and check the [expiry time](/guides/unix-timestamps), issuer and audience.

Base64URL does not hide anything either. What that means for the data you put into a token is covered in [why Base64 is not encryption](/guides/base64-is-not-encryption).

## References

- [RFC 7515: JSON Web Signature, with Base64URL defined in section 2](https://www.rfc-editor.org/rfc/rfc7515#section-2)
- [RFC 4648, section 5: Base64 with a URL-safe alphabet](https://www.rfc-editor.org/rfc/rfc4648#section-5)
- [RFC 7519: JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519)
- [MDN: Uint8Array.fromBase64()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/fromBase64)
- [Python: base64 module](https://docs.python.org/3/library/base64.html)
