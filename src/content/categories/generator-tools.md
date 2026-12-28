---
heading: Which generator should you use?
---

| You need | Use | Why |
| --- | --- | --- |
| A key for a database row | [UUID Generator](/uuid-generator), v7 | Starts with the time, so new rows sort last |
| An ID that does not show when it was made | UUID Generator, v4 | All random apart from the version marks |
| A password for an account | [Password Generator](/password-generator) | Can require upper case, lower case, digits and symbols |
| An API key or test token | [Random String Generator](/random-string-generator) | Hex, URL-safe or your own characters |
| A link, a Wi-Fi login or a contact that phones can scan | [QR Code Generator](/qr-code-generator) | PNG or SVG, and the code never expires |
| A code for a product label | [Barcode Generator](/barcode-generator) | EAN, UPC and Code 128, with the check digit |
| Numbers for a raffle or a game | [Random Number Generator](/random-number-generator) | Fair draws, with or without repeats |
| Text to fill a page layout | [Lorem Ipsum Generator](/lorem-ipsum-generator) | Counts paragraphs, sentences or words |

If the same input must always give the same result, you do not want a random value. The [Hash Generator](/hash-generator) does that.

## How random are they?

The UUID, password and string generators draw from the random source your browser provides for cryptography, not from `Math.random()`. What makes a value hard to guess is its length and how many different characters it can use. The last two show this as bits of entropy. For an API key, aim for 128 bits or more.

A UUID is made to be unique, not secret. It often ends up in links and logs, so do not use one as a password.

The values are created on your device and the page keeps no copy. Save what you need before you close it.
