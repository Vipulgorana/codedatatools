---
title: 'MD5, SHA-1 or SHA-256: which hash to use'
description: Two texts with the same MD5 to try yourself, measured speeds that may surprise you, and which hash fits files, passwords, API signatures and caches.
topic: security
datePublished: 2026-12-24
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [hash-generator, password-generator, random-string-generator]
---

Use SHA-256 unless something else is required. The only common exception is passwords, which need a slow function such as Argon2id or bcrypt and no plain hash at all.

| You want to | Use |
| --- | --- |
| Check a download or detect a changed file | SHA-256 |
| Sign a webhook or an API request | HMAC with SHA-256 |
| Store passwords | Argon2id, or bcrypt |
| Build a cache key or find duplicate files of your own | SHA-256, or a fast one such as BLAKE3 |
| Work with an old system that asks for MD5 | MD5, but not for security |

## See MD5 fail

These two texts differ in one letter. The 22nd is `A` in the first and `E` in the second:

```text
TEXTCOLLBYfGiJUETHQ4hAcKSMd5zYpgqf1YRDhkmxHkhPWptrkoyz28wnI9V0aHeAuaKnak
TEXTCOLLBYfGiJUETHQ4hEcKSMd5zYpgqf1YRDhkmxHkhPWptrkoyz28wnI9V0aHeAuaKnak
```

Their MD5 is the same, `faad49866e9498fc1719f5289e7a0269`. Paste one after the other into the [Hash Generator](/hash-generator), without a line break at the end, and choose "All of them" to compare. The SHA-256 values have nothing in common. The pair was made by the cryptographer Marc Stevens.

So a matching MD5 does not prove that two files are the same if somebody had a reason to cheat. SHA-1 has the same weakness since 2017, when two different PDF files with one SHA-1 value were published. Nobody has shown this for SHA-256.

MD5 still notices a broken download, because accidents don't produce matching hashes. But since SHA-256 does that as well, there is little reason to start with MD5 today.

## MD5 is not faster any more

Speed used to be the argument for MD5. We hashed a file of 512 MiB in Python on a server with an Intel Xeon processor and took the best of three runs:

| Hash | Time |
| --- | --- |
| BLAKE3 | 0.10 s |
| SHA-256 | 0.38 s |
| SHA-1 | 0.45 s |
| MD5 | 0.71 s |
| SHA-512 | 0.71 s |
| SHA3-256 | 1.56 s |

SHA-256 was almost twice as fast as MD5. Many current processors have instructions made for SHA-1 and SHA-256, and there are none for MD5. On an older processor without them the order can be the other way round.

## Why passwords are different

For a file, a fast hash is good. For a password it helps the thief. We took the SHA-256 of a six-digit code and let a simple Python script try all codes from 000000 on. It found the code after 0.35 seconds, on one processor core.

The same code hashed with [bcrypt at cost 12](/guides/bcrypt-72-bytes) needs 0.24 seconds for every single guess. The search then takes up to 66 hours in place of a third of a second, and each user needs a new search, because bcrypt mixes in a random salt.

The same is true for anything with few possible values. A hashed phone number or date of birth is not anonymous, because all of them can be tried. With names or email addresses, somebody can hash a list and compare. If you need such a value as a key, use HMAC with a secret key that is stored somewhere else.

## Signing: use HMAC, not hash(key + message)

It looks natural to put a secret in front of the message and hash both. With SHA-256, SHA-1 and MD5, a person who knows the hash and the length of the secret can add text to the message and calculate a valid hash for the longer version, without knowing the secret. HMAC was designed to prevent this. The [Hash Generator](/hash-generator) calculates it when you enter a key.

## Does a longer hash help?

SHA-512 is not "twice as safe" in practice, because SHA-256 is already out of reach. Choose SHA-384 or SHA-512 when a standard asks for it.

Shortening is fine for names, not for security. Git shows seven or more characters of a hash because they are enough to tell the commits of one project apart. A build tool can put eight characters into a file name. To compare a download, always compare the full value, as described in [how to verify a checksum](/guides/verify-file-checksum).

## References

- [Marc Stevens: HashClash, the program behind such pairs](https://github.com/cr-marcstevens/hashclash)
- [SHAttered: the first SHA-1 collision](https://shattered.io/)
- [NIST FIPS 180-4: Secure Hash Standard](https://csrc.nist.gov/pubs/fips/180-4/upd1/final)
- [RFC 2104: HMAC](https://datatracker.ietf.org/doc/html/rfc2104)
- [OWASP: Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
