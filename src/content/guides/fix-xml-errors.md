---
title: 'How to fix common XML errors'
description: Find out what an XML error message means and how to fix it, from unescaped ampersands and unclosed tags to text before the XML declaration.
topic: data
datePublished: 2026-12-23
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds:
  - xml-validator
  - xml-formatter
  - xml-viewer
  - xml-to-json
  - xml-minifier
  - excel-to-xml
  - xml-to-csv
  - xml-to-excel
---

An XML parser stops at the first error, and everything after it is unread. So fix the first message, then check again. The position is where the parser noticed the problem. The cause can be earlier, for example at a tag that was never closed.

The [XML Validator](/xml-validator) shows the first error of your file, and you can jump to its line and column.

## Find your error message

We gave the same broken documents to several parsers. Chrome, Edge and PHP report XML errors in the same words, because they use the same library, libxml2:

| Chrome and PHP | Cause |
| --- | --- |
| `xmlParseEntityRef: no name` | [A plain `&`](#an-ampersand-in-the-text) |
| `EntityRef: expecting ';'` | [A plain `&`](#an-ampersand-in-the-text), usually in a link |
| `StartTag: invalid element name` | A plain `<` in the text |
| `Opening and ending tag mismatch` | [Tags in the wrong order](#tags-that-do-not-match), or one not closed |
| `Premature end of data in tag` | The file was cut off, or a tag was never closed |
| `Entity 'nbsp' not defined` | [An HTML entity](#an-entity-xml-does-not-know) |
| `XML declaration allowed only at the start of the document` | [A line or space before it](#something-before-the-declaration) |
| `Start tag expected, '<' not found` | The text is not XML, or something was printed before it |
| `Extra content at the end of the document` | [A second root element](#more-than-one-root-element) |
| `Namespace prefix x on a is not defined` | [A missing `xmlns`](#a-prefix-without-a-namespace) |

Java programs, which include many build tools and servers, say it differently:

| Java | Cause |
| --- | --- |
| `The entity name must immediately follow the '&'` | A plain `&` |
| `must be terminated by the matching end-tag` | Tags in the wrong order, or one not closed |
| `XML document structures must start and end within the same entity` | The file was cut off, or a tag was never closed |
| `Content is not allowed in prolog` | Text before the first tag |
| `The processing instruction target matching "[xX][mM][lL]" is not allowed` | A line or space before the declaration |
| `The markup in the document following the root element must be well-formed` | A second root element |

Python is short. `not well-formed (invalid token)` covers a plain `&`, a plain `<` and an attribute without quotes, and also a file that is not in the encoding it claims. `junk after document element` is a second root element, and `no element found` means that the text is empty or was cut off. Python counts columns from 0 and Chrome from 1, so the same mistake is at column 8 in one and 9 in the other.

The messages in the sections below are those of the [XML Validator](/xml-validator).

## An ampersand in the text

```xml
<company>Tom & Jerry</company>
```

`This & starts an entity that has no ; at the end.` An `&` always starts an entity in XML, so a plain one must be written as `&amp;`. This also applies to links: `?a=1&b=2` becomes `?a=1&amp;b=2`.

A `<` in the text is written as `&lt;`. For longer pieces of code, wrap the text in a CDATA section:

```xml
<rule><![CDATA[ if (a < b && b < c) ]]></rule>
```

## Tags that do not match

```xml
<order><item>Tea</order></item>
```

`This is </order>, but <item> is the element that is open.` Close the tags in reverse order. If the order looks right, compare the spelling: XML is case-sensitive, so `<Item>` and `</item>` are two different names.

HTML habits cause the same message. `<br>` and `<img …>` have no closing tag in HTML, but XML needs `<br/>`.

## An entity XML does not know

`XML does not know the entity "&nbsp;".` XML itself knows five names: `&amp;`, `&lt;`, `&gt;`, `&quot;` and `&apos;`. All the others come from HTML. Use the character itself or its number, which is `&#160;` for a non-breaking space.

## Something before the declaration

`The XML declaration must be the very first thing in the document`, before any space or line break. An empty line or a space before it is enough to break it. Often a script printed a line break or a warning before the XML, so look at the first bytes of the response.

## More than one root element

```xml
<item>Tea</item>
<item>Coffee</item>
```

`<item> is a second root element.` A document has exactly one outer element. Wrap the list in one, such as `<items>`. If the file is a log with one document per line, split it and read each line separately.

## Attributes

| Wrong | Right |
| --- | --- |
| `<a id=5/>` | `<a id="5"/>` |
| `<input disabled/>` | `<input disabled="disabled"/>` |
| `<a id="1" id="2"/>` | One `id` per element |

## A prefix without a namespace

`The prefix "x" of <x:a> is not declared.` You probably copied a part out of a larger document, and the line that explains the prefix stayed behind. Look for `xmlns:x="…"` near the top of the original and add it to your outer element.

## Characters that are not allowed

XML 1.0 forbids most control characters, even as a number such as `&#1;`. They tend to come from old databases or terminal output. Remove them before you write the XML.

## No error, but still rejected

If the file is well-formed and the receiver refuses it, the structure is wrong for that receiver: an element is missing, has another name or is in the wrong order. That is described in a schema (XSD), which a well-formedness check does not look at. Ask for the schema or a working example. The [XML Viewer](/xml-viewer) helps to compare the structure of the two.

An SVG file is XML as well. If the picture stays blank although the file has no error, see [why an SVG does not show](/guides/svg-not-showing).

## References

- [W3C: XML 1.0](https://www.w3.org/TR/xml/)
- [W3C: Namespaces in XML 1.0](https://www.w3.org/TR/xml-names/)
