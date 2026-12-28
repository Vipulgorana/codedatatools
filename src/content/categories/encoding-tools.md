---
heading: What does your text look like?
---

Encoded text is easier to read once you know what it is. The characters usually give it away:

| It looks like | It is probably | Use |
| --- | --- | --- |
| `SGVsbG8=` | Base64 | [Base64 Decoder](/base64-decoder) |
| `iVBORw0KGgo` at the start | A PNG image in Base64 | [Base64 to Image](/base64-to-image) |
| `JVBERi0` at the start | A PDF in Base64 | [Base64 to PDF](/base64-to-pdf) |
| `eyJ` at the start, with two dots further on | A JWT | [JWT Decoder](/jwt-decoder) |
| `fish%20%26%20chips` | Percent-encoding from a URL | [URL Decoder](/url-decoder) |
| `48 65 6C 6C 6F` | Bytes in hex | [Hex to Text](/hex-to-text) |
| `01001000 01101001` | Bytes in binary | [Binary Translator](/binary-translator) |
| `Uryyb` | ROT13, or another Caesar cipher | [Caesar Cipher](/caesar-cipher) |
| `&lt;p&gt;` | HTML entities | [HTML Entity Decoder](/html-entity-decoder) |

To go the other way, there are the [Base64 Encoder](/base64-encoder), the [URL Encoder](/url-encoder), [Image to Base64](/image-to-base64) and, for a test token, the [JWT Encoder](/jwt-encoder).

## Encoded is not encrypted

None of these forms protects anything. There is no key, so whoever has the text can read it, and the same is true for the contents of a JWT. If the content is secret, encrypt it first and encode the result.

## If the result is unreadable

Try one step at a time. Some values were encoded twice, and a decoded URL can hold Base64 inside. If you get letters such as `Ã©`, the bytes are right and were read with the wrong character set, as the guide on [garbled characters](/guides/garbled-characters) explains. If nothing makes sense at all, the bytes may be a file or encrypted data and not text.
