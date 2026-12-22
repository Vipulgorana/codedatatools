---
definition: Convert JSON to well-formed XML 1.0 in your browser using predictable mapping conventions. JSON to XML wraps the document in a single root element, escapes XML characters, maps arrays to <item> tags, optionally turns @-prefixed keys into attributes, and explicitly rejects characters forbidden by XML 1.0.
steps:
  - Paste valid JSON into Input JSON, upload a .json or UTF-8 .txt file, or click Sample.
  - Choose Indentation (2 spaces, 4 spaces, or Compact) in the toolbar (or Options on mobile), plus Root element, XML declaration, or @-attribute mapping in Options.
  - Click Convert to XML or press Ctrl/⌘+Enter.
  - Review any XML_KEY_SANITIZED or duplicate-key notices, then use Copy or Download (<name>.xml or output.xml).
examples:
  - title: Convert objects, escaped strings, numbers and arrays to XML elements
    input: '{"service":"billing & tax <v2>","active":true,"id":90071992547409931234,"nil":null,"tags":["api","fast"]}'
    note: Special characters (&, <, >, quotes) are XML-escaped, null emits an empty self-closing element, and arrays expand into <item> elements.
  - title: Map @-prefixed keys to attributes and preserve order
    input: '{"@version":"2","#text":"Ready","item":{"123":"numeric-key"}}'
    note: Invalid XML tag starts like "@version", "#text", and "123" are deterministically prefixed or normalized (_version, _text, _123) by default with an XML_KEY_SANITIZED notice; enable "Map @key fields to attributes" in Options to emit XML attributes instead.
options:
  - name: Indentation (2 spaces / 4 spaces / Compact)
    description: Formats nested XML tags with 2 spaces, 4 spaces, or compact single-line output.
  - name: Root element (<root> / <data> / <document>)
    description: Wraps the entire JSON value in one top-level XML element so arrays, scalars, empty objects, and multi-key objects always produce a single-root XML 1.0 document.
  - name: Include XML declaration
    description: Checked by default to prepend <?xml version="1.0" encoding="UTF-8"?>.
  - name: Map @key fields to attributes
    description: 'Off by default. When enabled, primitive fields starting with @ (like @id) become attributes on the parent tag, and #text becomes element text content.'
  - name: Auto-process on input
    description: Unchecked on first use. Converts after a 300 ms pause up to 512 KiB.
errorReference:
  - code: XML_UNSUPPORTED_CHARACTER
    description: 'JSON string or key contains a control character (such as \u0000 or \u0007), U+FFFE/U+FFFF, or unpaired surrogate that is illegal in XML 1.0.'
  - code: XML_KEY_SANITIZED
    description: 'Info notice (XML still produced). One or more JSON keys contained invalid XML 1.0 name characters (or began with a digit/xml) and were deterministically prefixed/replaced with underscores (_).'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning (XML still produced). Repeated object keys become repeated sibling elements in original order.'
  - code: OUTPUT_TOO_LARGE
    description: 'Generated XML would exceed the 20 MiB output limit.'
  - code: INPUT_TOO_COMPLEX
    description: 'JSON AST exceeds the 2,000,000-node limit.'
  - code: INPUT_TOO_DEEP
    description: 'JSON nesting exceeds the 2,500-level converter limit.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB limit and was not processed.'
  - code: INPUT_INVALID_UNICODE
    description: 'Input contains a broken (unpaired) UTF-16 surrogate.'
  - code: INPUT_INVALID_UTF8
    description: 'Uploaded file contains invalid UTF-8 bytes.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'Unexpected token or unsupported whitespace outside string literals.'
  - code: JSON_UNEXPECTED_END
    description: 'Input ended before completing a value, object, or array.'
  - code: JSON_TRAILING_COMMA
    description: 'Trailing comma directly before } or ].'
  - code: JSON_MISSING_COMMA
    description: 'Missing comma between array items or object entries.'
  - code: JSON_MISSING_COLON
    description: 'Missing colon after an object key.'
  - code: JSON_EXPECTED_KEY
    description: 'Object keys must use double quotes.'
  - code: JSON_INVALID_NUMBER
    description: 'Invalid RFC 8259 number literal.'
  - code: JSON_INVALID_ESCAPE
    description: 'Invalid backslash escape sequence.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'Unescaped control character (U+0000–U+001F) inside quotes.'
  - code: JSON_UNTERMINATED_STRING
    description: 'Missing closing quote on a string literal.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'Standard JSON forbids // and /* ... */ comments.'
  - code: JSON_TRAILING_CONTENT
    description: 'Extra content after the first complete JSON root value.'
faq:
  - question: Is there a single standard way to convert JSON to XML?
    answer: No. JSON and XML use different data models (JSON has arrays and typed numbers/booleans/nulls; XML has attributes, named elements, and text nodes). JSON to XML uses explicit, documented conventions—single root tag, <item> elements for arrays, and optional @key attribute mapping.
  - question: What JSON semantics cannot be preserved identically in XML?
    answer: Without an external schema, XML text nodes do not distinguish numbers, booleans, and strings once written as <tag>42</tag> or <tag>true</tag>, and both null and empty string "" emit empty elements (<tag />). Empty arrays emit an empty element rather than repeated <item> tags.
  - question: What happens if a JSON key has spaces, starts with a digit, or is empty?
    answer: XML 1.0 forbids spaces, leading digits, and empty element names. Invalid characters are replaced with _ (and leading digits or reserved "xml..." prefixes get a leading _), and an XML_KEY_SANITIZED notice alerts you.
  - question: Why are characters like \u0000 or \u0007 rejected instead of stripped?
    answer: XML 1.0 explicitly forbids ASCII control characters outside tab, LF, and CR. Silently stripping bytes could corrupt data, so the converter rejects them with an exact position error.
relatedGuideIds:
  - json-minification
  - fix-invalid-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Common use cases

- Turning JSON API responses into well-formed XML payloads for SOAP, legacy ERP integrations, or XML schema testing.
- Serializing JSON arrays and numeric records without JavaScript floating-point rounding.

## Mapping rules and semantic limitations

- **Root & array convention:** Output always has one wrapping element (`<root>`, `<data>`, or `<document>`), and array items expand to `<item>` child elements so multi-root XML errors never occur.
- **Non-reversible type details:** XML text elements carry raw strings, numbers, and booleans uniformly (`null` and `""` both produce `<tag />`), and key sanitization (`XML_KEY_SANITIZED`) normalizes illegal tag characters.
- **Duplicate keys:** Repeated keys in a JSON object are emitted as sibling XML elements in original order and flagged with `JSON_DUPLICATE_KEY`.

## Common errors and troubleshooting

- **Element names differ from the JSON keys (`XML_KEY_SANITIZED`):** `first name` becomes `first_name`, `2` becomes `_2` and `soap:Body` becomes `soap_Body`. Namespace prefixes are not supported, so add them after the conversion.
- **Two different keys became the same element:** `a b` and `a_b` both turn into `<a_b>`. Rename one of them in the JSON if the receiving system must tell them apart.
- **`@id` became an element named `_id`:** Turn on **Map @key fields to attributes**. Only simple values can be attributes, so an `@` key that holds an object or array stays an element.
- **A character is refused (`XML_UNSUPPORTED_CHARACTER`):** XML 1.0 cannot contain characters such as `U+0000`, not even as an escape. Remove it from the JSON string at the reported position, or encode that value, for example as Base64.

## Limits and resource protection

- **Local Web Worker conversion:** Inputs above `128 KiB` run in a Web Worker with **Cancel** and a `30 s` timeout.
- **Application caps:** Input stops at `10 MiB`, nesting at `2,500` levels, AST nodes at `2,000,000`, and XML output at `20 MiB`. Outputs above `512 KiB` skip preview rendering while staying exportable.
- **Session clear:** Open **Options** → **Reset and discard undo history** to clear editor text and output.
