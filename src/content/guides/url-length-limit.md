---
title: 'Maximum URL length in browsers and servers'
description: Chrome accepts two million characters, but nginx, Apache and Node.js stop far earlier. See the limits we measured and what to do about error 414.
topic: security
datePublished: 2026-12-24
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [url-encoder, url-decoder]
---

Stay below 4,000 characters and a URL works on almost every server. On Microsoft's IIS the query alone must stay below 2,048. With 8,000 you are at the edge of what common web servers accept. The browser is rarely the problem, because the server or something in front of it gives up long before.

The HTTP standard sets no maximum. It only recommends that every program can handle at least 8,000 bytes.

## What servers accept

We sent longer and longer addresses to servers with their default settings until each one refused. The length is counted from the first `/`, without the domain:

| Server | Longest that worked | Then |
| --- | --- | --- |
| Gunicorn 27 | 4,081 | 414 URI Too Long |
| nginx 1.24 | 8,177 | 414 Request-URI Too Large |
| Apache 2.4 | 8,178 | 414 Request-URI Too Long |
| Node.js 22 | 16,355 | 431 Request Header Fields Too Large |
| Python `http.server` | 65,521 | 414 URI Too Long |

The odd numbers have a simple reason. nginx allows 8,192 bytes for the whole first line of the request, and `GET`, the spaces and `HTTP/1.1` are part of it. Gunicorn does the same with 4,094 bytes.

Node.js has one limit of 16 KB for the address and all headers together. A visitor with many cookies reaches it with a shorter URL, so the same link can work for you and fail for them.

## Limits in front of your server

| Service | URL limit in its documentation |
| --- | --- |
| Cloudflare | 16 KB |
| Amazon CloudFront | 8,192 bytes |
| IIS | 4,096 bytes for the path, 2,048 for the query string |

IIS answers with 404 and not with 414. If a page is only "not found" with a long query, look for `404.15` in its log.

## What Chrome accepts

Chromium 159 opened an address of 2,097,152 characters, which is 2 MB. With one character more it did not load the page, and `fetch` failed with `Failed to fetch`.

The old advice to stay under 2,000 characters comes from Internet Explorer, which stopped at 2,083. For browsers it is out of date. It is still sensible for links that people send to each other, since a chat or mail program may cut or break a long one.

## Why your URL is longer than it looks

The limit counts the encoded address. Characters that are not allowed in a URL grow to three for each byte:

| Text | Characters | In the URL |
| --- | --- | --- |
| `fish & chips` | 12 | 18 |
| `こんにちは` | 5 | 45 |
| `नमस्ते` | 6 | 54 |

JSON in a parameter suffers most, because its quotes, braces and colons are all encoded. A small filter shows it:

```json
{"filter": {"country": ["IN", "DE"], "price": {"min": 10, "max": 50}}, "sort": "-date"}
```

These 87 characters become 179. Without the spaces and with short names, `country=IN,DE&min=10&max=50&sort=-date` says the same in 38. Paste your own value into the [URL Encoder](/url-encoder) to see what it turns into.

## How to fix error 414

1. **Look at the address first.** A URL that grows with each click is a bug. Often a login page puts the current address into `returnTo`, and that address already has a `returnTo` in it. The [URL Decoder](/url-decoder) makes the layers visible.
2. **Send the data in the body.** Use `POST` for forms and for long lists of IDs.
3. **Save the state and link to it.** For a search that people share, store the filter on the server and put a short ID into the link.
4. **Keep it after a `#`.** The part after the `#` is never sent to the server, so its limits don't apply. Only scripts in the page can read it.
5. **Raise the limit** when none of this is possible. In nginx the setting is `large_client_header_buffers`, in Apache `LimitRequestLine`, in Gunicorn `limit_request_line` and in Node.js `--max-http-header-size`. Every proxy on the way needs the change as well.

There is also a new HTTP method for this case. `QUERY` was published as RFC 10008 in June 2026. It sends a body like `POST`, and like `GET` it promises to change nothing, so an answer may be cached and a request may be repeated. Check that your framework and your proxy know it before you rely on it.

## References

- [RFC 9110: URI references and their length](https://datatracker.ietf.org/doc/html/rfc9110#section-4.1)
- [RFC 10008: The HTTP QUERY Method](https://datatracker.ietf.org/doc/html/rfc10008)
- [Cloudflare: connection limits](https://developers.cloudflare.com/fundamentals/reference/connection-limits/)
- [AWS: CloudFront quotas](https://docs.aws.amazon.com/general/latest/gr/cf_region.html)
- [Microsoft: IIS request limits](https://learn.microsoft.com/en-us/iis/configuration/system.webserver/security/requestfiltering/requestlimits/)
- [Guidelines for URL display in Chromium](https://chromium.googlesource.com/chromium/src/+/main/docs/security/url_display_guidelines/url_display_guidelines.md)
