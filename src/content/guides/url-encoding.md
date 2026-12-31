---
title: 'URL encoding: %20, + and double encoding'
description: See which characters need percent-encoding in a URL, when a space becomes %20 or a plus sign, and how to find and fix values that were encoded twice.
topic: security
datePublished: 2026-12-23
dateModified: 2026-12-26
status: published
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
relatedToolIds: [url-encoder, url-decoder, html-entity-encoder]
---

Some characters have a job in a URL. `&` separates parameters, `#` starts the fragment and `/` separates path parts. When such a character belongs to your data, write it as a percent sign and its byte in hexadecimal: `&` becomes `%26`.

The [URL Encoder](/url-encoder) does this for a value that you paste.

## Encode each value, not the finished URL

Say you search for `fish & chips`. Put into a URL without encoding, the server gets the parameter `q` with the value "fish " and a second parameter named " chips". Encoded first, it stays together:

```text
https://example.com/search?q=fish%20%26%20chips&page=2
```

The `&` before `page` is not encoded, because there it does its normal job. This is why you encode the parts before joining them. Once they are joined, nobody can tell the two kinds of `&` apart.

In JavaScript, `encodeURIComponent` is for one value and `encodeURI` is for an address that is already put together:

```js
encodeURIComponent('fish & chips'); // fish%20%26%20chips
encodeURI('fish & chips'); // fish%20&%20chips
```

For a query string, `URLSearchParams` does the joining and the encoding for you.

## Is a space %20 or a plus sign?

Both are used, in different places:

- `%20` works everywhere in a URL.
- `+` means a space only in the query string, in the format of HTML forms. In a path, `+` is a plus.

`URLSearchParams` writes `fish+%26+chips`. A server that reads form data turns the plus signs back into spaces. This is also why a real plus must be `%2B`. If someone searches for `C++` and the link holds `q=C++`, many servers see a C and two spaces. The same happens to phone numbers such as `+49…` and to email addresses with a plus.

## Letters outside ASCII

They are written as their UTF-8 bytes, so one character can take several groups. `é` is `%C3%A9`. This also makes an address longer, which matters because [servers limit the length](/guides/url-length-limit). If you meet `%E9` instead, it comes from an older encoding, Latin-1, and a UTF-8 decoder reports an error.

## Encoded twice

`%2520` in a link is the typical sign. The space became `%20`, and then the percent sign itself was encoded as `%25`. The page shows `%20` where a space should be.

1. Decode the value once. If the result still has `%20` or `%3A` in it, it was encoded twice.
2. Look for two places that encode. Often your code encodes a value and then passes it to a library that does it again.
3. Remove one of them, usually your own.

Do not solve it by decoding twice on the server. A value that really contains `%20` as text would then change.

## A URL inside a URL

A return address in a parameter is a value like any other, so encode all of it:

```text
/login?next=https%3A%2F%2Fexample.com%2Fcart%3Fid%3D7%26step%3D2
```

Without this, `&step=2` would belong to the login page.

## It is not for HTML

A URL in an `href` attribute needs a second kind of escaping, because `&` also starts an entity in HTML. That is a separate step, described in [which characters to escape in HTML](/guides/escape-html).

Try your own value in the [URL Encoder](/url-encoder), or paste a broken link into the [URL Decoder](/url-decoder) to see what a server reads.

## References

- [RFC 3986: URI syntax](https://datatracker.ietf.org/doc/html/rfc3986)
- [WHATWG URL Standard: form encoding](https://url.spec.whatwg.org/#application/x-www-form-urlencoded)
- [MDN: encodeURIComponent](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent)
- [MDN: URLSearchParams](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams)
