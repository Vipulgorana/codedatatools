---
definition: Convert well-formed XML to JSON locally in your browser without sending files to a server. XML to JSON maps elements, attributes, repeated tags, and text nodes deterministically while flagging XML semantics (comments, processing instructions, CDATA boundaries, and mixed-content order) that JSON cannot represent losslessly.
steps:
  - Paste XML into Input XML, upload an .xml file, or click Sample.
  - Optionally adjust Indentation, Attribute prefix (@, _, or none), Text content key (#text, $text, or text), and Child elements array behavior.
  - Click Convert to JSON or press Ctrl/⌘+Enter.
  - Check any XML_JSON_LOSSY_CONVERSION notice if comments/CDATA/mixed-content were simplified, then Copy or Download.
examples:
  - title: Convert elements, attributes, and repeated sibling tags
    input: '<order id="007"><total currency="USD">19.50</total><tag>a</tag><tag>b</tag><empty/></order>'
    note: Numeric strings such as "007" and "19.50" remain JSON strings to preserve leading zeros and formatting.
  - title: Map an element with attributes and text content
    input: '<price currency="EUR">42.00</price>'
    note: 'Attributes map with @ prefix alongside the #text key cleanly.'
options:
  - name: Indentation (2 spaces / 4 spaces / Compact)
    description: Sets output JSON formatting. Defaults to 2 spaces. Shown in desktop toolbar and Options drawer.
  - name: Attribute prefix (@ / _ / None)
    description: Prefix applied to XML attribute keys inside element objects. Defaults to @, aligning with JSON to XML.
  - name: Text content key (#text / $text / text)
    description: Key name used for an element's character data when that element also carries attributes or child tags.
  - name: Child elements (Array when repeated / Always arrays)
    description: Default wraps repeated sibling tags in a JSON array and keeps single tags as objects/values; Always arrays ensures predictable array schemas for every child element.
errorReference:
  - code: XML_EMPTY_INPUT
    description: 'Input contains no XML document.'
  - code: XML_INVALID_DECLARATION
    description: 'Malformed XML declaration or declaration not at start of document.'
  - code: XML_INVALID_COMMENT
    description: 'Malformed or unterminated XML comment.'
  - code: XML_INVALID_PI
    description: 'Invalid processing instruction.'
  - code: XML_DTD_UNSUPPORTED
    description: 'DOCTYPE declarations and custom entities are disabled locally for security.'
  - code: XML_UNCLOSED_CDATA
    description: 'CDATA section missing closing "]]>".'
  - code: XML_INVALID_CDATA_END
    description: 'Literal "]]>" outside CDATA.'
  - code: XML_INVALID_NAME
    description: 'Invalid XML 1.0 QName.'
  - code: XML_INVALID_ATTRIBUTE
    description: 'Malformed attribute syntax or unescaped "<".'
  - code: XML_DUPLICATE_ATTRIBUTE
    description: 'Duplicate attribute or expanded namespace attribute.'
  - code: XML_UNBOUND_NAMESPACE
    description: 'Undeclared namespace prefix or invalid reserved binding.'
  - code: XML_UNKNOWN_ENTITY
    description: 'Undeclared named entity without DTD resolution.'
  - code: XML_INVALID_ENTITY_REF
    description: 'Invalid numeric character reference or disallowed XML 1.0 code point.'
  - code: XML_INVALID_CHARACTER
    description: 'Disallowed XML 1.0 character.'
  - code: XML_TAG_MISMATCH
    description: 'Closing tag does not match opening element.'
  - code: XML_UNCLOSED_TAG
    description: 'Unclosed opening element at end of input.'
  - code: XML_MULTIPLE_ROOTS
    description: 'Multiple root elements in one document.'
  - code: XML_MISSING_ROOT
    description: 'No root element found.'
  - code: XML_UNEXPECTED_CONTENT
    description: 'Unexpected character data outside root element.'
  - code: XML_UNEXPECTED_EOF
    description: 'Unexpected end of input.'
  - code: INPUT_INVALID_UNICODE
    description: 'Unpaired UTF-16 surrogate in input.'
  - code: INPUT_INVALID_UTF8
    description: 'Invalid UTF-8 bytes in uploaded file.'
  - code: INPUT_TOO_LARGE
    description: 'Exceeds the 10 MiB input limit.'
  - code: INPUT_TOO_DEEP
    description: 'Nesting depth exceeds 2,500.'
  - code: INPUT_TOO_COMPLEX
    description: 'Node count exceeds 500,000 or element attributes exceed 10,000.'
  - code: OUTPUT_TOO_LARGE
    description: 'Converted JSON exceeds the 20 MiB output cap.'
  - code: INPUT_BOM_STRIPPED
    description: 'Info notice: leading UTF-8 BOM stripped.'
  - code: XML_JSON_LOSSY_CONVERSION
    description: 'Warning (output still produced): XML comments, processing instructions, CDATA delimiters, mixed-content ordering, or interleaved sibling order cannot be preserved identically in JSON.'
faq:
  - question: Why are XML text numbers and booleans converted as JSON strings?
    answer: XML has no schema-free distinction between text, integers, and booleans—keeping values as strings preserves leading zeros like "007", trailing decimals like "19.50", and ZIP codes without data corruption.
  - question: When is XML-to-JSON conversion lossy?
    answer: Whenever XML uses comments, processing instructions, CDATA sections, mixed text/element interleaving, or non-adjacent repeated element ordering. A warning banner lists the exact simplified semantics whenever any of those constructs appear.
  - question: 'Why is the same element sometimes an object and sometimes an array?'
    answer: 'By default an element becomes a JSON array only when it repeats under the same parent, so a list with one entry is converted to a single value. Set Child elements to Always arrays when your code needs one consistent shape.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Turning structured API, SVG, or feed XML payloads into JSON objects for quick inspection or downstream JSON pipelines.
- Controlling array consistency with **Always arrays** when single vs. multiple child elements must decode to uniform JSON shapes.

## Mapping conventions and information loss

- **Root wrapper:** JSON output wraps the root element `{ "<rootTag>": ... }`. Self-closing empty elements `<tag/>` become `null`; explicit `<tag></tag>` becomes `""`.
- **Attributes & text:** Element attributes emit under `<prefix><name>` (`@id` by default), matching [JSON to XML](/json-to-xml). Elements containing both attributes/children and character data store text under `#text` (configurable).
- **Prototype safety:** Object entries are serialized directly without mutating JavaScript object prototypes, keeping `__proto__` XML names completely inert.

## Common errors and troubleshooting

- **Lossy conversion notice (`XML_JSON_LOSSY_CONVERSION`):** The document contains comments, CDATA, mixed content or interleaved elements. Keep the XML if you need to convert back exactly.
- **DOCTYPE rejected (`XML_DTD_UNSUPPORTED`):** Remove the DOCTYPE line and replace any custom entities with their text.

## Limits and resource protection

- Runs locally in browser memory (`10 MiB` hard input limit, Web Worker above `128 KiB`, `2,500`-level nesting cap, `500,000` nodes, `20 MiB` output cap). DTDs and external entities are disabled.
