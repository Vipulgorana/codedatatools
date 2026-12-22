---
definition: Inspect compact JSON Web Tokens (RFC 7519 JWS) locally in your browser without network requests or server logging. JWT Decoder parses Base64URL header and payload JSON losslessly, shows raw signature bytes, converts NumericDate claims (exp, iat, nbf) into readable UTC timestamps and expiry status, flags unsecured alg:"none" headers, and recognizes 5-part encrypted JWE tokens. Decoding never verifies cryptographic signatures.
steps:
  - Paste a compact 3-part JWS (header.payload.signature) into Encoded JWT, upload a token file, or click Sample.
  - Click Decode JWT or press Ctrl/⌘+Enter.
  - Review the Header JSON, Payload Claims JSON, raw Base64URL signature, and exp/iat/nbf expiry status.
  - Confirm any warnings (such as alg:"none", expired tokens, or 5-part encrypted JWE notices) before acting on claim contents.
examples:
  - title: Inspect an RFC 7519 compact JWS with header, payload, and expiration timestamp
    input: 'eyJ0eXAiOiJKV1QiLA0KICJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'
    note: Decodes header/payload JSON losslessly and translates exp 1300819380 to 2011-03-22T18:43:00.000Z without claiming signature verification.
  - title: Recognize a 5-part encrypted JWE token without throwing errors
    input: 'eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkEyNTZHQ00ifQ.OKOawDo13gRp2ojaHV7LFpZcgV7T6DVZKTyKOMTYUmKoTCVJRgckCL9kiMT03JGeipsEdY3mx_etLbbWSrFr05kLzcSr4qKAq7YN7e9jwQRb23nfa6c9d-StnImGyFDbSv04uVuxIp5Zms1gNxKKK2Da14B8S4rzVRltdYwam_lDp5XnZAYpQdb76FdIKLaVmqgfwX7XWRxv2322i-vDxRfqNzo_tETK3pEh9Y.48V1_ALb6US04U3b.5eym8TW_c8SuK0ltJ3rpYIzOeDQz7TALvtu6UG9oMo4vpzs9tX_EFShS8iB7j6jiSdiwkIr3ajwQzaBtQD_A.XFBoMYUZodetZdvTiFvSkQ'
    note: Reports the protected JOSE header when available and explicitly states that encrypted payloads cannot be decoded without decryption keys.
options:
  - name: Auto-process on input
    description: Disabled on first load so pasted tokens are inspected deliberately. Enable to auto-decode as you edit.
  - name: Reset and discard undo history
    description: Available inside Options; clears pasted token text, decoded output, and editor undo history from this tab session.
errorReference:
  - code: JWT_EMPTY_INPUT
    description: 'Input is empty or contains whitespace only.'
  - code: JWT_BEARER_PREFIX
    description: 'Token starts with "Bearer ". Remove the HTTP header scheme prefix and paste only header.payload.signature.'
  - code: JWT_INVALID_SEGMENTS
    description: 'Compact JWS requires exactly 3 dot-separated segments (or 5 for encrypted JWE tokens).'
  - code: JWT_INVALID_PADDING
    description: 'Compact JWT segments must use unpadded Base64URL per RFC 7515 §2.'
  - code: JWT_INVALID_BASE64URL
    description: 'A token segment contains invalid Base64URL characters or malformed length.'
  - code: JWT_INVALID_UTF8
    description: 'Decoded header or payload bytes are not valid UTF-8 JSON.'
  - code: JWT_INVALID_HEADER_JSON
    description: 'Decoded JWT header is not valid RFC 8259 JSON.'
  - code: JWT_INVALID_HEADER_TYPE
    description: 'Decoded JWT header must be a JSON object.'
  - code: JWT_INVALID_PAYLOAD_JSON
    description: 'Decoded JWT payload is not valid RFC 8259 JSON.'
  - code: JWT_SIGNATURE_NOT_VERIFIED
    description: 'Warning: always displayed because decoding Base64URL JSON does not verify cryptographic signatures.'
  - code: JWT_ALG_NONE
    description: 'Warning: unsecured JWT (alg:"none") carries no signature and can be freely modified.'
  - code: JWT_ENCRYPTED_JWE
    description: 'Warning: 5-part encrypted JWE payload cannot be decoded locally without decryption keys.'
  - code: JWT_EXPIRED
    description: 'Warning: numeric exp claim is earlier than the current system time.'
  - code: JWT_NOT_YET_VALID
    description: 'Warning: numeric nbf claim is later than the current system time.'
  - code: INPUT_TOO_LARGE
    description: 'Token exceeds the 512 KiB input limit.'
faq:
  - question: Does decoding a JWT verify its signature or prove it is genuine?
    answer: No. Compact JWT headers and payloads are simply Base64URL-encoded JSON (not encrypted in JWS). Anyone can craft or edit the claims unless a backend verifies the cryptographic signature with the trusted key.
  - question: Why does an "alg":"none" token trigger an extra warning?
    answer: RFC 7519 and RFC 7515 allow unsecured JWTs whose alg header is "none" and signature is empty. Accepting alg:"none" in server authentication code is a classic security vulnerability, so this tool flags it visibly.
  - question: Why does a 5-part token say it is encrypted and cannot be decoded?
    answer: Tokens with five dot-separated segments use JSON Web Encryption (JWE) rather than JWS. Without the private or symmetric decryption key, only the first protected header segment can be inspected.
  - question: Is it safe to paste sensitive tokens here?
    answer: All decoding runs locally inside your browser without network requests, logging, cookies, or token storage. Even so, avoid pasting live production secrets on shared or untrusted computers.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Debugging OAuth 2.0 / OpenID Connect `id_token` claims (`iss`, `sub`, `aud`, `exp`, `iat`, `nbf`) offline without uploading bearer credentials to a remote decoder.
- Spotting expired tokens, clock-skewed `nbf` claims, and accidental `"alg": "none"` fixtures during integration testing.

## Common errors and troubleshooting

- **Bearer prefix (`JWT_BEARER_PREFIX`):** Paste only the token, without the `Bearer ` text from the Authorization header.
- **Wrong number of segments (`JWT_INVALID_SEGMENTS`):** A signed token has exactly two dots. A missing part usually means that the token was truncated.
- **Token reported as expired (`JWT_EXPIRED`):** The `exp` claim is compared with your device clock, so check that the clock is correct.

## Limits and resource protection

- Runs locally in browser memory (`64 KiB` worker threshold, `30 s` timeout, `512 KiB` token size limit). Tokens are never transmitted, persisted, or logged anywhere.
