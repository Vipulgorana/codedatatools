---
headings:
  definition: What can you see inside a JWT?
  steps: How to decode a JWT
  examples: Sample tokens
  options: Options
showExampleSizes: false
definition: |-
  A JSON Web Token is three parts joined by dots: a header, a set of claims and a signature. The first two are only Base64URL, so anyone holding the token can read them.

  JWT Decoder shows them as formatted JSON and turns the times into dates. It does not check the signature, so it cannot tell you that a token is genuine.
steps:
  - Paste the token into Encoded JWT, without the word Bearer.
  - The header and payload appear at once.
  - Check exp, iat and nbf, then the audience and issuer.
  - Verify the signature in your server code before you trust any claim.
examples:
  - title: A signed access token (made up)
    input: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImsxIn0.eyJzdWIiOiJ1c2VyLTQyIiwiaXNzIjoiaHR0cHM6Ly9hdXRoLmV4YW1wbGUuY29tIiwiYXVkIjoib3JkZXJzLWFwaSIsImlhdCI6MTc5ODAwMDAwMCwiZXhwIjoxNzk4MDAzNjAwfQ.c2lnbmF0dXJl'
    note: 'The claims name a user, an issuer and an audience. exp is one hour after iat. The signature is a placeholder and is shown but not checked.'
  - title: A token with no signature
    input: 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJ0ZXN0Iiwicm9sZSI6ImFkbWluIn0.'
    note: 'The header says alg none and nothing follows the last dot. A server must reject a token like this, and the tool warns about it.'
options:
  - name: Update as you type
    description: Decodes a token as soon as you paste it.
  - name: Clear all and history
    description: In the History menu. Removes the token, the result and the editor history.
errorReference:
  - code: JWT_EMPTY_INPUT
    description: 'There is nothing here except spaces or line breaks.'
  - code: JWT_BEARER_PREFIX
    description: 'The text starts with the word Bearer. Paste only the token after it.'
  - code: JWT_INVALID_SEGMENTS
    description: 'A token has 3 parts with dots between them, or 5 if it is encrypted. This text has another number.'
  - code: JWT_INVALID_PADDING
    description: 'A part of the token ends with an = sign, which tokens leave out.'
  - code: JWT_INVALID_BASE64URL
    description: 'A part of the token has a character that is not allowed, or it was cut off.'
  - code: JWT_INVALID_UTF8
    description: 'A part of the token does not decode to text.'
  - code: JWT_INVALID_HEADER_JSON
    description: 'The header decodes to something that is not JSON.'
  - code: JWT_INVALID_HEADER_TYPE
    description: 'The header is JSON, but not an object.'
  - code: JWT_INVALID_PAYLOAD_JSON
    description: 'The payload decodes to something that is not JSON.'
  - code: JWT_SIGNATURE_NOT_VERIFIED
    description: 'Warning. Always shown, because decoding does not check the signature.'
  - code: JWT_ALG_NONE
    description: 'Warning. The token has alg "none" and no signature, so anyone can change it.'
  - code: JWT_ENCRYPTED_JWE
    description: 'Warning. The token has five parts, which means that it is encrypted (JWE). Its payload cannot be read without the key.'
  - code: JWT_EXPIRED
    description: 'Warning. The token has expired: exp is earlier than the time on your device.'
  - code: JWT_NOT_YET_VALID
    description: 'Warning. The token is not valid yet: nbf is later than the time on your device.'
  - code: INPUT_TOO_LARGE
    description: 'The token is larger than 512 KiB.'
faq:
  - question: Can it verify my signature?
    answer: 'No. That needs the secret or the public key, and it belongs on the server that accepts the token. Do it with a maintained JWT library.'
  - question: Why is a valid-looking token marked as expired?
    answer: 'The exp time is compared with the clock of your computer. Check that the clock is right.'
  - question: What about tokens with five parts?
    answer: 'Those are encrypted tokens, called JWE. Only the header can be read without the key.'
  - question: Should I paste a production token?
    answer: 'The tool does not send it anywhere, but a live token works like a password until it expires. Prefer a test token, and do not decode one on a shared computer.'
relatedGuideIds:
  - jwt-base64url
  - base64-is-not-encryption
  - unix-timestamps
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Claims worth checking while debugging

| Claim | Question to ask |
| --- | --- |
| `iss` | Is it the issuer your service trusts? |
| `aud` | Is your service in the audience? |
| `exp` | Is it still in the future? |
| `nbf` | Has that time arrived? |
| `sub` | Is this the user you expected? |

A 401 error with a readable, unexpired token usually means a wrong audience, issuer or key.

To read a single Base64 value, use the [Base64 Decoder](/base64-decoder). To re-indent claims you copied, use the [JSON Formatter](/json-formatter).

## Token troubleshooting

**"Input starts with Bearer".** Remove that word and the space after it.

**"A token has 3 parts separated by dots."** The token was cut off, or an opaque session ID was pasted. Not every token is a JWT.

**Padding is rejected.** The parts of a JWT are written without `=`. Something re-encoded the value.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `512 KiB` |
| Updates as you type | Up to `256 KiB` |

The token is decoded in your browser. It is not sent to our servers, not saved by the site and not added to the page address.
