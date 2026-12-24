---
title: 'SVG not showing: causes and how to fix each one'
description: Is your SVG broken, blank, much too large or black? Match what you see to the cause and fix it, with results from our tests of each fault in Chromium.
topic: images
datePublished: 2026-12-24
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [svg-viewer, svg-to-png, image-to-base64, xml-validator]
---

If the browser shows the sign for a broken image, the file has a fault in its code or the server sends it with the wrong type. If the space stays empty, the drawing is there, but outside the visible part or without a size. Start with what you see.

We built a small file for each fault and loaded it in Chromium 159 with an `<img>` tag.

## A broken image

| Fault | Fix |
| --- | --- |
| No `xmlns` on the first element | Add `xmlns="http://www.w3.org/2000/svg"` |
| `&` or `&nbsp;` in the text | Write `&amp;` and `&#160;` |
| A tag that isn't closed | Close it, as in `<path d="…"/>` |
| `xlink:href` without its namespace | Write `href` |
| An empty line before `<?xml …?>` | Delete the line |
| `<!doctype html>` at the top | Delete it |
| Sent as `text/plain` or `text/html` | Send `Content-Type: image/svg+xml` |

The first one is so common because the same code works when it stands directly in an HTML page. HTML forgives almost everything in this list. An `.svg` file is XML, and there one mistake is enough to show nothing.

The [XML Validator](/xml-validator) finds most of these with the line number. The missing `xmlns` is not an XML error, so use the [SVG Viewer](/svg-viewer) for that. It adds the attribute.

To check the type that your server sends, run:

```sh
curl -I https://example.com/logo.svg
```

## An empty space

**The drawing lies outside the `viewBox`.** The `viewBox` says which part of the drawing area is shown. We moved a circle to position 112 in a `viewBox` of `0 0 24 24`: the image loaded without an error and was empty. Many files exported from a drawing program have this problem when the shapes were placed far from the corner. Set the `viewBox` to the place where the shapes are, or fit the page to the drawing before you export it.

**There is no size at all.** Without `viewBox`, `width` and `height` the browser uses 300 × 150 pixels, whatever the drawing needs. In a flex container with no width of its own, an SVG with only a `viewBox` shrank to 0 × 0 in our test. Give it a width in CSS.

**The color comes from a hidden SVG.** Gradients are often kept in one SVG at the top of the page, hidden with `display: none`. Chromium then draws nothing where the gradient is used. Hide that SVG with `position: absolute; width: 0; height: 0` instead. The same thing happens when two icons on a page use the same `id` for different gradients and the first icon is hidden.

## Much too large

An SVG with a `viewBox` but no `width` fills all the space it gets. Our 24 pixel icon was 600 pixels wide in a container of 600. Put `width="24" height="24"` into the file, or set the size in CSS.

## Black instead of colored

In an `<img>` tag, an SVG knows nothing about the page around it. `currentColor` becomes black, and a CSS variable such as `var(--accent)` has no value, so the shape is black too. To color an icon from the page, put the SVG code directly into the HTML.

## A photo inside the SVG is missing

An SVG in an `<img>` tag may not load other files. Our test server didn't even get a request for the picture. Opened directly in a tab, the same file loaded it, so the file looks fine until you use it. Put the picture into the SVG as a data URI, which [Image to Base64](/image-to-base64) can make. Fonts from the web are blocked in the same way. Turn the text into paths or use a common font.

## A data URI in CSS doesn't work

A `#` ends the address, so a color such as `#f00` cuts the image off. Write `%23f00`:

```css
.icon {
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Crect width='24' height='24' fill='%23f00'/%3E%3C/svg%3E");
}
```

Base64 avoids the question, but the text is longer.

## When a PNG is the better answer

Some places take no SVG at all, such as many upload forms and chat programs. [SVG to PNG](/svg-to-png) turns the drawing into pixels. Choose twice the size at which it will be shown, so that it stays sharp on phones.

## References

- [SVG 2: The viewBox attribute](https://www.w3.org/TR/SVG2/coords.html#ViewBoxAttribute)
- [SVG 2: Processing modes for images](https://www.w3.org/TR/SVG2/conform.html#processing-modes)
- [MDN: SVG element](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/svg)
