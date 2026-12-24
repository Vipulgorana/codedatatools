---
title: 'How to fix common XML errors'
description: Find out what an XML error message means and how to fix it, from unescaped ampersands and unclosed tags to text before the XML declaration.
topic: data
datePublished: 2026-12-23
dateModified: 2026-12-23
status: published
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
relatedToolIds: [xml-validator, xml-formatter, xml-viewer, xml-to-json, xml-minifier]
---

An XML parser stops at the first error, and everything after it is unread. So fix the first message, then check again. The position is where the parser noticed the problem. The cause can be earlier, for example at a tag that was never closed.

The messages below are those of the [XML Validator](/xml-validator). Other programs use different words for the same problems.

## An ampersand in the text

```xml
<company>Tom & Jerry</company>
```

`Unterminated entity reference missing ";".` An `&` always starts an entity in XML, so a plain one must be written as `&amp;`. This also applies to links: `?a=1&b=2` becomes `?a=1&amp;b=2`.

A `<` in the text is written as `&lt;`. For longer pieces of code, wrap the text in a CDATA section:

```xml
<rule><![CDATA[ if (a < b && b < c) ]]></rule>
```

## Tags that do not match

```xml
<order><item>Tea</order></item>
```

`Closing tag </order> does not match open element <item>.` Close the tags in reverse order. If the order looks right, compare the spelling: XML is case-sensitive, so `<Item>` and `</item>` are two different names.

HTML habits cause the same message. `<br>` and `<img …>` have no closing tag in HTML, but XML needs `<br/>`.

## An entity XML does not know

`Unsupported or undeclared entity "&nbsp;".` XML itself knows five names: `&amp;`, `&lt;`, `&gt;`, `&quot;` and `&apos;`. All the others come from HTML. Use the character itself or its number, which is `&#160;` for a non-breaking space.

## Something before the declaration

`XML declaration "<?xml ...?>" may only appear at byte 0 of the document.` The line `<?xml version="1.0"?>` must be the very first thing in the file. An empty line or a space before it is enough to break it. Often a script printed a line break or a warning before the XML, so look at the first bytes of the response.

## More than one root element

```xml
<item>Tea</item>
<item>Coffee</item>
```

`Second root element <item> found.` A document has exactly one outer element. Wrap the list in one, such as `<items>`. If the file is a log with one document per line, split it and read each line separately.

## Attributes

| Wrong | Right |
| --- | --- |
| `<a id=5/>` | `<a id="5"/>` |
| `<input disabled/>` | `<input disabled="disabled"/>` |
| `<a id="1" id="2"/>` | One `id` per element |

## A prefix without a namespace

`Unbound namespace prefix "x" on element <x:a>.` You probably copied a part out of a larger document, and the line that explains the prefix stayed behind. Look for `xmlns:x="…"` near the top of the original and add it to your outer element.

## Characters that are not allowed

XML 1.0 forbids most control characters, even as a number such as `&#1;`. They tend to come from old databases or terminal output. Remove them before you write the XML.

## No error, but still rejected

If the file is well-formed and the receiver refuses it, the structure is wrong for that receiver: an element is missing, has another name or is in the wrong order. That is described in a schema (XSD), which a well-formedness check does not look at. Ask for the schema or a working example. The [XML Viewer](/xml-viewer) helps to compare the structure of the two.

## References

- [W3C: XML 1.0](https://www.w3.org/TR/xml/)
- [W3C: Namespaces in XML 1.0](https://www.w3.org/TR/xml-names/)
