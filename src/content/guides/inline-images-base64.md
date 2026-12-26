---
title: 'When to put an image into a page as Base64'
description: Base64 makes an image a third larger, but compression takes most of that back. See what we measured for photos, icons and CSS files, and when to inline.
topic: images
datePublished: 2026-12-24
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [image-to-base64, base64-to-image]
---

Put an image into the code when the page has to be a single file, or when the image is a small icon that appears at the top of one page. In most other cases a normal image file is better. The usual reason given is that Base64 is 33% larger. That is true for the text, but it is not the real problem.

If yours is such a case, [Image to Base64](/image-to-base64) turns the file into a data URI, an `<img>` tag or a CSS rule.

## What happens to the 33%

Base64 writes three bytes as four characters. But servers send HTML and CSS compressed, and gzip removes most of what Base64 added. We took twelve small photos, 160 × 120 pixels each, saved as JPEG:

| Twelve photos | Size |
| --- | --- |
| As files | 59,852 bytes |
| As Base64 | 79,828 bytes |
| As Base64, sent with gzip | 53,619 bytes |

The last number is even below the first, because each small JPEG starts with the same tables and gzip stores them once. With a single picture you don't get that bonus. A 42,282 byte WebP photo came to 42,704 bytes as compressed Base64, which is about 1% more.

SVG is the opposite. The file is text and compresses well by itself, and Base64 hides the repetition from gzip:

| The icon of this site | Size with gzip |
| --- | --- |
| SVG file or `<svg>` in the HTML | 1,915 bytes |
| Percent-encoded data URI | 1,925 bytes |
| Base64 data URI | 2,628 bytes |

So don't use Base64 for an SVG if you can choose. In HTML, paste the `<svg>` element itself. In CSS, use the percent-encoded form, where `<` is `%3C` and `#` is `%23`:

```css
.dot {
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Ccircle cx='4' cy='4' r='4' fill='%23b45309'/%3E%3C/svg%3E");
}
```

## The real cost is the second visit

We loaded a page with the twelve photos in Chrome, slowed down to 1.6 Mbit/s with a delay of 150 ms, over HTTP/2. These are the times until the page was complete, and the data that was transferred:

| What you compare | Image files | Base64 in the HTML |
| --- | --- | --- |
| First visit | 0.69 s, 61 KB | 0.42 s, 54 KB |
| Second visit | 0.17 s, 0.2 KB | 0.42 s, 54 KB |

On the first visit Base64 won, because the browser did not have to ask for the pictures after reading the page. On the second visit the files came from the cache, and the Base64 page had to be sent in full again. The same happens when a visitor opens another page of your site with the same logo.

Files can also wait. With `loading="lazy"` and the photos far down the page, the first visit needed 0.3 KB, because Chrome did not fetch them until someone scrolled. An image in the HTML is always sent.

## In a CSS file it delays the text

A stylesheet is cached, so the second visit is fine. But the browser shows nothing until the stylesheet has arrived. With the twelve photos as files, the first text appeared after 0.34 seconds. With the photos inside the CSS it took 0.61 seconds, although the text needed none of them.

One small icon in a stylesheet does no harm. A collection of them makes every visitor wait for icons that may not be on the page.

## When it is the right choice

- **A report or an export** that people save and send as one HTML file.
- **A small icon** at the top of a page that is usually visited once, such as a landing page.
- **A tiny blurred preview** that is shown while the real photo loads.
- **An API or a JSON file** that has room for text only.

## If the image does not appear

- **The start is missing.** The address has to begin with the type, such as `data:image/png;base64,`. Plain Base64 is not an address.
- **The site forbids it.** With a Content Security Policy, `img-src` has to list `data:`. The browser console then shows a message about a violated directive.
- **The text was cut.** Long strings suffer when they are copied from a terminal or a database field with a limit. Paste yours into [Base64 to Image](/base64-to-image) to see what is left of the picture.

To make a data URI, an `<img>` tag or a CSS rule from a file, use [Image to Base64](/image-to-base64). Make the picture smaller first. Which format to pick is explained in [the comparison of image formats](/guides/image-formats).

## References

- [MDN: data URLs](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Schemes/data)
- [MDN: CSP img-src](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/img-src)
- [MDN: lazy loading](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Lazy_loading)
