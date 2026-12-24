---
title: 'Whitespace in HTML: where a line break shows up'
description: A line break between two tags can add a gap of 4 pixels or push a column onto the next line. See where HTML keeps whitespace and how to avoid surprises.
topic: code
datePublished: 2026-12-24
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [html-formatter, html-viewer, css-formatter]
---

HTML turns any run of spaces, tabs and line breaks into one space. It does not turn it into nothing. Between two links, buttons, images or `inline-block` elements, that one space is visible, so formatting or minifying the code can change the page.

Between block elements such as `div`, `p` and `li` the space disappears, and the line breaks don't matter.

## Two columns that no longer fit

This is the classic case. Both boxes have `display: inline-block` and a width of 50%:

```html
<div class="half">A</div><div class="half">B</div>
```

They stand next to each other. Now a formatter puts each one on its own line:

```html
<div class="half">A</div>
<div class="half">B</div>
```

In Chrome, B drops below A. The line break became a space, and 50% + 50% + a space is more than 100%. With two links in a 16 px sans-serif font, the same line break made a gap of about 4 pixels. The width depends on the font and its size, which is why a fixed negative margin is a poor fix.

The good fix is flexbox. Between the items of a flex container, whitespace has no effect, and we measured a gap of 0:

```css
.row {
  display: flex;
  gap: 1rem;
}
```

Now you decide about the space, and the layout of the code is free.

## Where whitespace counts

| Place | What happens |
| --- | --- |
| Between blocks (`div`, `p`, `li`) | Nothing is shown |
| Inside a flex or grid container | Nothing is shown between items |
| Between inline elements (`a`, `span`, `img`, `button`) | One space |
| In `pre` and `textarea` | Every character is kept |
| Anywhere with `white-space: pre-wrap` | Every character is kept |

`pre` and `textarea` have one exception. A line break directly after the opening tag is dropped. Everything after it counts, so a neatly indented `textarea` starts with spaces in the field:

```html
<textarea>
    hello
  </textarea>
```

The value here is four spaces, `hello`, a line break and two more spaces. Write the content and both tags without any indentation.

## Smaller surprises

- **A space before a comma.** If the comma stands on the next line after `</b>`, readers see "Tea , coffee".
- **`:empty` does not match.** A `<p>` with only a line break in it is not empty for CSS. Without the line break it is.
- **`textContent` has the line breaks.** For a button whose label is on a line of its own, `textContent` returns `"\n Save\n "` and `innerText` returns `"Save"`. In a test, use `trim()`.
- **A gap below an image.** It looks like whitespace but isn't. An image stands on the baseline like a letter, with room below for letters such as g. `display: block` on the image removes it.

## Why Prettier writes tags in such an odd way

Prettier keeps inline whitespace as it is. If a line has to be broken and there is no space, it breaks inside a tag:

```html
<li>
  <a class="button button-primary" href="/checkout/address"
    >Continue to address</a
  ><a class="button" href="/cart">Back to cart</a>
</li>
```

It is hard to read, but the page stays the same. If you know that spaces don't matter in your project, for example because everything uses flexbox, set `htmlWhitespaceSensitivity` to `ignore`.

Our [HTML Formatter](/html-formatter) also leaves inline tags such as `a` and `strong` inside their sentence. It can't see your CSS, though. If a `div` is set to `inline-block`, a new line next to it can add a space. After formatting a page that you didn't write, compare both versions in the [HTML Viewer](/html-viewer).

## What about minifying?

Removing all whitespace between tags goes wrong in the opposite direction, and "One Two" becomes "OneTwo". A careful minifier shortens each run to one space and removes it only next to block elements. You gain little anyway, because servers send HTML compressed.

## References

- [CSS Text: white space processing](https://drafts.csswg.org/css-text/#white-space-processing)
- [MDN: how whitespace is handled](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_text/Whitespace)
- [Prettier: whitespace-sensitive formatting](https://prettier.io/blog/2018-11-07-1.15.0.html#whitespace-sensitive-formatting)
