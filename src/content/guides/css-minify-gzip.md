---
title: 'Is minifying CSS worth it with gzip or Brotli?'
description: 'Measured on Bootstrap and Animate.css: how much minifying and compression each save, which one to set up first, and how to check your own site.'
topic: code
datePublished: 2026-12-24
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [css-minifier, css-formatter]
---

Yes, but compression does most of the work. If your server sends CSS without gzip or Brotli, fix that first. Minifying then takes off a little more, and it costs nothing once it is part of your build.

## Two stylesheets, measured

We minified two public stylesheets with our [CSS Minifier](/css-minifier) and compressed them before and after. Sizes are in bytes.

Bootstrap 5.3.9, `bootstrap.css`:

| Sent as | Original | Minified | Saved |
| --- | --- | --- | --- |
| No compression | 280,620 | 235,071 | 16% |
| gzip, level 6 | 33,359 | 30,772 | 8% |
| Brotli, level 11 | 24,503 | 22,619 | 8% |

Animate.css 4.1.1, `animate.css`:

| Sent as | Original | Minified | Saved |
| --- | --- | --- | --- |
| No compression | 95,374 | 76,404 | 20% |
| gzip, level 6 | 5,966 | 5,365 | 10% |
| Brotli, level 11 | 4,676 | 4,282 | 8% |

For Bootstrap, gzip alone saves about 247,000 bytes. Minifying the compressed file saves another 2,600.

## Why the savings do not add up

Compression replaces text that repeats with a short reference to the first copy. Line breaks and indentation repeat all the time, so they are already almost free after gzip. Comments are different. They are ordinary sentences that appear once, so removing them still helps.

## What else minifying does

The browser unpacks the file before it reads it. A minified file is shorter at that point too, so there is less to go through. The difference is small for a normal stylesheet.

It also removes your comments from the public file. That is tidy, but it is no protection. Anyone can make the file readable again with a [CSS Formatter](/css-formatter).

## Check what your site sends

Open the developer tools of your browser, go to the Network tab, reload the page and select the stylesheet. Under the response headers, look for `content-encoding`. The value `br` means Brotli, `gzip` means gzip and `zstd` means Zstandard. If the line is missing, the file came without compression.

You can also ask from a terminal:

```text
curl -s -o /dev/null -D - -H "Accept-Encoding: br, gzip" https://example.com/style.css
```

Many hosting services compress CSS on their own. On your own server it is usually a few lines of configuration.

## A bigger saving than both

Rules that no page uses are still sent. In Chrome or Edge, the Coverage tool shows how much of each stylesheet the open page needs. Try several pages and screen widths before you delete anything, because a rule can belong to a menu or an error message that you did not open.

## References

- [RFC 9110: Content-Encoding](https://datatracker.ietf.org/doc/html/rfc9110#section-8.4)
- [RFC 7932: Brotli](https://datatracker.ietf.org/doc/html/rfc7932)
- [MDN: HTTP compression](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Compression)
- [Chrome: Coverage tool](https://developer.chrome.com/docs/devtools/coverage)
