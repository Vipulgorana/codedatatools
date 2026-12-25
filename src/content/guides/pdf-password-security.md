---
title: 'How safe is a password on a PDF?'
description: A PDF password can be strong or worthless. We tried out every birth date in seconds, and removed a printing ban without any password. What to do instead.
topic: pdf
datePublished: 2026-12-24
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [protect-pdf, unlock-pdf, password-generator]
---

The encryption of a current PDF is strong. Nobody opens such a file by breaking it. They try passwords, and that works well when the password is a date, a name or a short word. With five or six random words the file is safe.

The other kind of protection, a ban on printing or copying, is only a request.

## Two locks that look the same

| Question | Password to open | Ban on printing or copying |
| --- | --- | --- |
| What you notice | The file asks for a password | It opens, but buttons are gray |
| Without the password | The content can't be read | The content is there for everyone |
| Real protection? | Yes, with a good password | No |

We made a PDF that opens for everyone but forbids printing and copying, with the secret owner password that this needs. The free program `qpdf` removed the ban without asking for it:

```sh
qpdf --decrypt locked.pdf free.pdf
```

This is not a trick. The viewer has to decrypt the pages to show them, so everything it needs is in the file. The ban is a note next to it that a program may or may not respect. Our [Unlock PDF](/unlock-pdf) page does the same.

## How fast is a birth date found?

Banks and employers often send PDFs that open with a date of birth. There are 35,429 dates between 1930 and the end of 2026. We protected a file with `04071985` and let a short Python script try all of them in order, on one processor core of a normal server:

| Encryption | Tries per second | All dates |
| --- | --- | --- |
| RC4, 128 bits (old files) | 7,200 | 5 seconds |
| AES, 128 bits | 6,800 | 5 seconds |
| AES, 256 bits | 240 | 2.5 minutes |

The right date came up after 3 seconds with both older kinds. AES-256 is about 30 times slower to try, which was done on purpose. It makes a good password better and does not save a bad one. Programs made for this task are far faster than our script.

An eight-digit number of any kind isn't much better. There are 100 million of them, which is about 4 hours for our script with 128 bits.

## Which password is enough?

Use five or six random words, such as `maple-orbit-cactus-ferry-drum`, or 16 random characters. The [Password Generator](/password-generator) makes both. How the numbers add up is explained in [how long a password should be](/guides/password-length).

These add nothing: a capital letter at the start, a year at the end, or the name of the recipient.

## Sending it

- **Never put the password in the same email.** Whoever reads one also has the other. Call, or send a text message.
- **Watch the file name.** It is not encrypted. `termination-letter-rivera.pdf` tells the story without being opened.
- **Remember that a copy is forever.** A password can't be changed in a file that was already sent, and you can't take it back.
- **Keep the original.** If the password is lost, nobody can restore the file.

For something that many people need over a long time, a shared folder with accounts is better. There you can take access away again.

## Protecting and unlocking your own files

[Protect PDF](/protect-pdf) encrypts with AES-256 in your browser, so the file and the password are not sent anywhere. If a statement asks for the same password each month, [Unlock PDF](/unlock-pdf) saves a copy without it, once you have typed it. Put that copy somewhere safe.

To hide only one line in a document, a password doesn't help. See [why a black box does not remove text](/guides/redact-pdf).

## References

- [qpdf: PDF encryption](https://qpdf.readthedocs.io/en/stable/encryption.html)
- [NIST SP 800-63B: password guidelines](https://pages.nist.gov/800-63-4/sp800-63b.html)
