---
title: 'bcrypt: which cost, and the 72 byte limit'
description: We gave six bcrypt programs a password that was wrong after character 72. Four let it in. How to handle long passwords, and the time each cost takes.
topic: security
datePublished: 2026-12-25
dateModified: 2026-12-25
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
relatedToolIds: [bcrypt-generator, password-generator, hash-generator]
---

Two decisions make bcrypt safe or unsafe in your application: how much work a hash costs, and what happens to passwords longer than 72 bytes. Start with a cost of 12, measure it on your server, and refuse passwords over 72 bytes when they are set.

The [Bcrypt Generator](/bcrypt-generator) warns you when a password is longer than that. It also checks whether a password fits a hash you already have.

## What happens after byte 72

bcrypt reads 72 bytes and no more. What a library does with the rest is its own choice. We stored a password of 72 letters plus `RIGHT` and then logged in with the same 72 letters plus `WRONG`:

| Library | Storing it | Login with the wrong end |
| --- | --- | --- |
| PHP 8.3, `password_hash` | No warning | Accepted |
| Node, `bcrypt` 6.0 | No warning | Accepted |
| Node, `bcryptjs` 3.0 | No warning | Accepted |
| Apache, `htpasswd -B` | No warning | Accepted |
| Go, `x/crypto` 0.62 | Error | |
| Python, `bcrypt` 5.1 | Error | |

Go refuses to store such a password. But when a hash of exactly 72 letters was already there, its check accepted 73. Python refused in both cases.

For passwords that people type, this is hardly a danger. Whoever knows the first 72 bytes knows the password. It gets serious when something else stands in front of the password. In 2024, Okta hashed the user ID, the user name and the password together with bcrypt for a cache. With a user name of 52 characters or more, there was no room left for the password, and under certain conditions a login worked without the right one.

**So never put a user name, an ID or a long fixed secret in front of the password.**

### Bytes are not characters

A letter from a to z takes 1 byte, `ü` takes 2, `密` takes 3 and 😀 takes 4. A family emoji made of three people takes 18, so four of them fill the limit. Count bytes, not characters:

```js
new TextEncoder().encode(password).length <= 72
```

```php
strlen($password) <= 72
```

## If long passwords must be allowed

Hash the password with a fast method first and give the result to bcrypt. That works, but one detail matters: the first hash has to be text and not raw bytes. Some versions of bcrypt stop at a zero byte. Of 200,000 raw SHA-256 values that we made, 12% contained one. PHP 8.3 refuses such input with an error.

```python
import base64, bcrypt, hashlib

def prepare(password):
    digest = hashlib.sha384(password.encode()).digest()
    return base64.b64encode(digest)  # always 64 characters

stored = bcrypt.hashpw(prepare(password), bcrypt.gensalt(12))
```

With this in front, the password ending in `WRONG` was refused. OWASP advises using HMAC with a secret key instead of the plain SHA-384, so that hashes from another leaked site can't be tried on yours. Existing hashes don't fit the new method. Convert each one when its owner logs in.

## Which cost?

Each step doubles the time. These are averages on one core of a rented server, and yours will differ:

| Cost | PHP | Node `bcrypt` | Node `bcryptjs` |
| --- | --- | --- | --- |
| 10 | 49 ms | 51 ms | 69 ms |
| 11 | 98 ms | 103 ms | 145 ms |
| 12 | 212 ms | 205 ms | 280 ms |
| 13 | 415 ms | 413 ms | 571 ms |
| 14 | 803 ms | 870 ms | 1,105 ms |

OWASP names 10 as the minimum. A cost of 12 kept one core of our server busy for a fifth of a second, so that core can check about five logins per second. If many people log in at nine in the morning, that is the number to plan with.

The cost is written in each hash, so old ones keep working when you raise it. PHP has `password_needs_rehash()` to find them at the next login.

## Mistakes that lock people out

**The column is too short.** A hash has 60 characters. We cut one to 50, and PHP and both Node packages answered "wrong password" without any hint about the cause. Use a column of 255 characters, which also fits later methods.

**A space was copied.** Passwords from an email or a chat often end with one. Test the password and the hash in the [Bcrypt Generator](/bcrypt-generator), which runs in your browser.

**The hash was put into a config file.** `$2b$12$` looks like three variables to a shell. Use single quotes.

## bcrypt or Argon2?

For a new system, OWASP recommends Argon2id, which has no limit of 72 bytes. An application that uses bcrypt with a good cost has no need to hurry. MD5, SHA-1 and plain SHA-256 are another matter: they are far too fast for passwords, as [the comparison of hashes](/guides/md5-sha1-sha256) shows.

## References

- [OWASP: Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [Okta: security advisory from October 2024](https://trust.okta.com/security-advisories/okta-ad-ldap-delegated-authentication-username/)
