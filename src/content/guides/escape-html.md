---
title: 'Which characters to escape in HTML, and where'
description: Learn which five characters to escape in HTML, why the place matters more than the list, and why escaped text sometimes appears on the page as it is.
topic: code
datePublished: 2026-12-23
dateModified: 2026-12-23
status: published
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
relatedToolIds: [html-entity-encoder, html-entity-decoder, html-viewer, url-encoder]
---

To show text in an HTML page as text, replace these characters:

| Character | Write | Why |
| --- | --- | --- |
| `&` | `&amp;` | Starts an entity |
| `<` | `&lt;` | Starts a tag |
| `>` | `&gt;` | Ends a tag |
| `"` | `&quot;` | Ends an attribute value |
| `'` | `&#39;` | Ends an attribute value |

Accented letters and emoji need no escaping when the page is served as UTF-8.

For more than a line or two, paste the text into the [HTML Entity Encoder](/html-entity-encoder). It replaces all five.

If you do it by hand with search and replace, start with `&`. Otherwise you would escape the ampersands you have just added, and `<` would end up as `&amp;lt;`.

## Why it matters

A comment field receives this:

```html
<img src=x onerror="alert(1)">
```

Printed into the page without escaping, it is an image tag that runs a script in the browser of everyone who reads the comment. This is cross-site scripting. Escaped, it is a harmless line of text.

## The place decides

Escaping these five characters protects two places: the text between tags, and attribute values in quotes. In other places it does not help:

- **An attribute without quotes.** In `<input value=…>` a space is enough to start a new attribute. Always write the quotes.
- **`href` and `src`.** `javascript:alert(1)` has none of the five characters. Check that the address starts with `https:` or another scheme you allow.
- **Inside `<script>`.** Entities are not decoded there. Put the value in a `data-` attribute and read it from your code.
- **Event attributes such as `onclick`.** The browser decodes the entities first and then runs the result as code. Do not put user data there.

## Let your tools do it

React, Vue, Angular and most server templates escape inserted values by default. The holes are the features that switch it off, such as `dangerouslySetInnerHTML` in React or `v-html` in Vue. Search your code for them.

In plain JavaScript, set `textContent` instead of `innerHTML`. It treats the value as text, so there is nothing to escape.

If users may send real HTML, for example from a rich text editor, escaping is the wrong tool, because it would show the tags. Use a sanitizer that keeps only the elements you allow.

## The page shows &amp;lt; or &amp;amp;

The text was escaped twice. Usually it was escaped before saving, and then the template did it again. Store the original text and escape once, at the moment you write HTML. The same database value may later go into an email, a CSV file or an app, and each of them has its own rules.

To repair stored text, decode it once with the [HTML Entity Decoder](/html-entity-decoder) and compare. To prepare a code sample for an article, use the [HTML Entity Encoder](/html-entity-encoder).

## URLs in links

A query string contains `&`, so in an attribute it is written as `&amp;`:

```html
<a href="/search?q=tea&amp;page=2">Next</a>
```

The browser turns it back before it opens the link. Browsers also accept a plain `&` here, but some names are read as entities. `&copy=2` in the text of a page becomes ©=2. The values in the address have [their own encoding](/guides/url-encoding), which comes first.

## References

- [OWASP: Cross Site Scripting Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
- [HTML Standard: character references](https://html.spec.whatwg.org/multipage/syntax.html#character-references)
- [MDN: Node.textContent](https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent)
