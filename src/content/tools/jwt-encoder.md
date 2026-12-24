---
headings:
  definition: 'Make a token you can test with'
  steps: 'Sign a JWT'
  examples: 'Two payloads'
  options: 'What you can set'
showExampleSizes: false
definition: |-
  A JSON Web Token has three parts: a header, your payload and a signature. The first two are only Base64URL, and anybody can read them. The signature proves that somebody with the secret wrote them.

  This page signs with a shared secret, the HS family. It helps when you test an API and need a token with a certain user, role or expiry time.
steps:
  - 'Write the payload as JSON. sub is usually the user, and exp the time when the token stops working.'
  - 'Type the secret that your server uses under Secret.'
  - 'Pick the algorithm your server expects. Most use HS256.'
  - 'Select Sign token, and copy the result.'
examples:
  - title: 'A user with a role'
    input: |-
      {
        "sub": "user-311",
        "role": "editor",
        "iat": 1767225600,
        "exp": 1767229200
      }
    note: 'Signed with the example secret and HS256. The token was valid for an hour, because exp is 3,600 seconds after iat.'
  - title: 'An expiry time in milliseconds'
    input: '{ "sub": "user-311", "exp": 1767229200000 }'
    note: 'Date.now() in JavaScript counts milliseconds. Read as seconds, this token would be valid for about 56,000 years, so the page warns you.'
options:
  - name: 'Secret'
    description: 'The key both sides know. It starts with an example, so replace it with yours.'
  - name: 'Algorithm'
    description: 'HS256, HS384 or HS512. The number is the size of the SHA-2 hash.'
  - name: 'Secret is'
    description: 'Text by default. Choose Base64 if your server decodes the secret first, as many Java servers do.'
  - name: 'Key ID'
    description: 'Adds kid to the header, for servers with more than one key.'
errorReference:
  - code: JWT_NO_SECRET
    description: 'The secret is empty.'
  - code: JWT_NOT_AN_OBJECT
    description: 'The payload is a list or a single value and not an object in { }.'
  - code: JWT_SECRET_NOT_BASE64
    description: 'Secret is is set to Base64, but the secret has other characters.'
  - code: JWT_SHORT_SECRET
    description: 'Warning. The secret is shorter than the standard asks for.'
  - code: JWT_TIME_NOT_SECONDS
    description: 'Warning. exp, iat or nbf is a text, or looks like milliseconds.'
  - code: JWT_NO_EXPIRY
    description: 'Info. Without exp the token is valid until you change the secret.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning. A name repeats in one object. The last value counts.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'A character stands where JSON doesn''t allow it.'
  - code: JSON_UNEXPECTED_END
    description: 'The JSON stops too early, often because the paste was cut off.'
  - code: JSON_TRAILING_COMMA
    description: 'A comma stands before a closing bracket.'
  - code: JSON_MISSING_COMMA
    description: 'A comma between two items is missing.'
  - code: JSON_MISSING_COLON
    description: 'A colon after a name is missing.'
  - code: JSON_EXPECTED_KEY
    description: 'Names need double quotes.'
  - code: JSON_INVALID_NUMBER
    description: 'A number is not written as JSON allows, such as 007 or .5.'
  - code: JSON_INVALID_ESCAPE
    description: 'A backslash is followed by a wrong character.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'A text contains a raw line break or tab.'
  - code: JSON_UNTERMINATED_STRING
    description: 'A text has no closing quote.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'JSON has no comments.'
  - code: JSON_TRAILING_CONTENT
    description: 'More text follows after the end of the document.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character pair.'
  - code: INPUT_TOO_DEEP
    description: 'The payload has more than 100 levels.'
  - code: INPUT_TOO_COMPLEX
    description: 'The payload has more than 50,000 values.'
  - code: INPUT_TOO_LARGE
    description: 'The payload is larger than 256 KiB.'
faq:
  - question: 'Can I use my real secret here?'
    answer: 'It is not sent anywhere. Still, whoever has the secret can sign in as any user, so a separate secret for tests is the better habit.'
  - question: 'How long should the secret be?'
    answer: 'At least as long as the hash: 32 bytes for HS256, 48 for HS384 and 64 for HS512. RFC 7518 asks for that, and some libraries refuse less. A short word can be guessed from a single token.'
  - question: 'Can it sign with RS256 or ES256?'
    answer: 'No, only with a shared secret. RS256 and ES256 need a private key, which should stay on your server.'
  - question: 'Can somebody read my payload?'
    answer: 'Yes. The payload is not encrypted. Paste a token into the [JWT Decoder](/jwt-decoder) to see it. Don''t put passwords into it.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## JWT troubleshooting

**The server says "invalid signature".** Check whether it decodes the secret from Base64 first, and look for a line break at the end of the secret in your settings file. The algorithm has to be the same too.

**"Token expired" right away.** exp is in the past, or the clock of the server is wrong. The [Unix Timestamp Converter](/unix-timestamp-converter) shows which time a number stands for.

**The token differs from the one of another tool.** Spaces and the order of the header fields change the text and with it the signature. Both tokens are valid.

**A cookie or header is cut off.** Browsers limit a cookie to about 4 KB. Put only an ID into the token and look up the rest on the server.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Payload | `256 KiB` |
| Automatic processing | Up to `128 KiB` |
| Output preview | Up to `128 KiB` |

Payload and secret stay in this tab. The secret is not stored, so it is gone when you reload the page. Tokens with all three algorithms were checked with the PyJWT library.
