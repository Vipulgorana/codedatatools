---
title: Why Base64 is not encryption
description: Base64 hides a password from a quick glance, not from a person who wants it. See where this goes wrong and what to use in its place.
topic: security
datePublished: 2026-12-23
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
relatedToolIds:
  - base64-decoder
  - base64-encoder
  - jwt-decoder
  - base64-to-pdf
  - caesar-cipher
---

Base64 has no key. Whoever has the text can turn it back into the original with one command, so it keeps nothing secret.

Here is a password in Base64:

```text
ZGItcGFzc3dvcmQtNDI=
```

And here is all the work it takes to read it:

```text
$ echo 'ZGItcGFzc3dvcmQtNDI=' | base64 -d
db-password-42
```

You don't need a terminal for it either. Paste a string of your own into the [Base64 Decoder](/base64-decoder) and see what it says.

## What Base64 is for

Some places accept only plain text: an email body, a JSON field, an HTTP header. An image or a compressed file contains bytes that would break there. Base64 rewrites those bytes with 64 harmless characters, and the other side changes them back.

That has a price. Three bytes become four characters, so the data grows by about a third. What you get for it is safe transport, not privacy.

The standard for Base64, RFC 4648, warns about this mix-up. It says that the encoding hides things like passwords from view without giving them any real protection, and that people have leaked passwords because of it.

## Encoding, encryption and hashing

| Method | Needs a key | Can be reversed | Use it to |
| --- | --- | --- | --- |
| Encoding, such as Base64 | No | Yes, by anyone | Fit data into a text format |
| Encryption, such as AES-GCM | Yes | Only with the key | Keep data secret |
| Hashing, such as SHA-256 | No | No | Compare or check data |

"Cannot be reversed" has a limit. A short or common password can still be found by hashing millions of guesses. That is why passwords need a slow hash made for them, such as Argon2id.

## Where people get caught

### HTTP Basic authentication

The browser joins the user name and password with a colon and encodes them:

```text
Authorization: Basic cmVwb3J0czpXaW50ZXItMjAyNg==
```

Decode the last part and you have `reports:Winter-2026`. Only HTTPS keeps this header private on its way to the server. If the header ends up in a log file, the password is in the log file.

### Kubernetes Secrets

The values under `data:` in a Secret are Base64, which makes the file look protected. If you commit that file to Git, you have published the password. By default Kubernetes also stores Secrets unencrypted in its own database, etcd. Encryption at rest has to be switched on.

### JSON Web Tokens

The middle part of a normal signed token is Base64URL. This one:

```text
eyJzdWIiOiI0MiIsInJvbGUiOiJhZG1pbiJ9
```

says `{"sub":"42","role":"admin"}`. The signature stops people from changing the content, but not from reading it. Leave out anything the user should not see. You can look inside a token of your own with the [JWT Decoder](/jwt-decoder).

The encoding is there so that the token fits into an HTTP header or a URL. [Why JWTs use Base64URL](/guides/jwt-base64url) explains how it differs from plain Base64 and how to decode it without errors.

A signed token has three parts joined by dots:

| Part | Contains | Can anyone read it? |
| --- | --- | --- |
| Header | The signing algorithm | Yes |
| Payload | The claims, such as the user and the expiry time | Yes |
| Signature | Proof that the first two parts were not changed | It can be read, but forging it needs the key |

Decoding a token is therefore not the same as checking it. A server has to verify the signature and the expiry time before it trusts any claim. If the claims themselves must stay secret, use an encrypted token (JWE, five parts) or keep the data on the server.

### Settings and source code

An API key in Base64 inside a mobile app or a script is still in there. Tools that look for leaked keys can decode it as easily as you can.

## What to use in its place

- **Sending data:** use HTTPS. It encrypts the whole request, headers included.
- **Passwords of your users:** store a hash made with Argon2id, scrypt or bcrypt. You never need the original back.
- **API keys and database passwords:** keep them in a secret manager or in environment variables set outside the repository.
- **Files or fields that must stay secret:** encrypt them with a well-known library, and keep the key somewhere else.

Encryption and Base64 often appear together, and that is fine. Encrypted data is made of raw bytes, so programs encrypt first and then use Base64 to put the result into JSON or a text file. The secrecy comes from the first step.

## If you find a password in Base64

Treat it as a password in plain text. Ask who could read the file, the log or the repository, and change the password to [a new random one](/password-generator). Deleting the line is not enough, because old copies stay in the Git history and in backups.

If you are not sure what a string contains, the [Base64 Decoder](/base64-decoder) shows it. Random-looking bytes may be encrypted or compressed. Readable text was never protected.

## References

- [RFC 4648, section 12: security considerations of Base64](https://www.rfc-editor.org/rfc/rfc4648#section-12)
- [RFC 7617: the Basic HTTP authentication scheme](https://www.rfc-editor.org/rfc/rfc7617)
- [RFC 7519: JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519)
- [Kubernetes: Secrets](https://kubernetes.io/docs/concepts/configuration/secret/)
- [OWASP: Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
