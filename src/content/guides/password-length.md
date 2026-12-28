---
title: 'How long should a password be?'
description: What NIST recommends for password length, how much each extra character adds, and why length helps more than swapping letters for symbols.
topic: security
datePublished: 2026-12-24
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [password-generator, random-string-generator, password-strength-checker]
---

Use 16 or more random characters and keep them in a password manager. For the few passwords that you type yourself, take six random words. Both are longer than the 15 characters that the US standards body NIST requires when a password is the only protection of an account.

## What NIST asks of websites

NIST updated its rules for passwords in 2025, in SP 800-63B-4:

- At least 15 characters if the password is the only sign-in step, and at least 8 if there is a second step.
- No rules such as "one capital letter and one symbol".
- No forced change every few months, only after a sign that the password has leaked.
- A check against lists of common and leaked passwords.
- Password managers must work.

These are rules for the service, and many sites still do it the old way. They show what matters: length, and not being on a list.

## What one more character adds

The strength of a random password is counted in bits. Each bit doubles the number of guesses. With capital and small letters, digits and symbols, our [Password Generator](/password-generator) picks from 88 characters, which gives about 6.5 bits for each one.

| Random password | Bits | Time to try them all |
| --- | --- | --- |
| 8 characters | 52 | 1 hour |
| 10 characters | 65 | 1 year |
| 12 characters | 78 | 7,000 years |
| 16 characters | 103 | Out of reach |

The times assume that someone stole the password file of a site, the site used a fast hash, and the attacker tries a trillion passwords per second. A good site uses a slow hash, which makes every row much better. You cannot see which one a site uses, so plan for the bad case.

## Length or symbols?

Twenty random small letters have 94 bits. Twelve characters of every type have 78. The longer one is stronger and easier to type on a phone.

This holds only when the characters are random. `Summer2026!` has 11 characters of all types, but it follows a pattern that attackers try early: a word, a year and an exclamation mark. Changing `a` to `@` is on their list too.

## Passwords that you have to remember

You need to remember only a few, such as the one for your computer and the one for the password manager. Take words that are chosen at random. The EFF publishes a list of 7,776 words made for this, with one word for five throws of a die. Six words give 77 bits.

Do not pick the words yourself, and do not use a line from a song. People choose far less randomly than they think.

## Length does not help against everything

- **You use the same password twice.** One site leaks it, and others are tried with it. Use a different one everywhere.
- **You type it into a fake page.** A long password is stolen as easily as a short one. A password manager helps, because it does not fill in the password at the wrong address.
- **Someone reads along on your device.** Turn on a second step, or use a passkey where a site offers one.

## Keys and tokens for programs

Nobody types an API key, so it can be long. Aim for at least 128 bits, which is 32 hex characters or 22 URL-safe ones. The [Random String Generator](/random-string-generator) shows the bits for your settings.

## References

- [NIST SP 800-63B-4: Passwords](https://pages.nist.gov/800-63-4/sp800-63b/authenticators/)
- [EFF: Dice-generated passphrases](https://www.eff.org/dice)
- [OWASP: Password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
