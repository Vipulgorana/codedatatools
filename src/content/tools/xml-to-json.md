---
headings:
  definition: How are elements and attributes written?
  steps: How to convert XML to JSON
  examples: XML and the JSON it becomes
  options: Mapping options
showExampleSizes: false
definition: |-
  Each element becomes a key. Its attributes get an @ in front, repeated elements become an array, and an element with only text becomes a string.

  JSON has no comments and no mix of words and tags, so some documents lose detail. The tool tells you when that happens.
steps:
  - Paste XML into Input XML, or upload an .xml file.
  - Set the attribute prefix, the text key and Child elements to match your code.
  - Select Convert to JSON, or press Ctrl+Enter (⌘+Enter on a Mac).
  - Read any conversion warning, then copy or download the JSON.
examples:
  - title: Attributes and repeated elements
    input: '<order id="007"><item sku="A"><qty>1</qty></item><item sku="B"><qty>2</qty></item><note/><memo></memo></order>'
    note: 'The two item elements form an array. All values are strings, so 007 keeps its zeros. The self-closing note becomes null and the empty memo becomes an empty string.'
  - title: Text next to an attribute
    input: '<price currency="EUR">42.00</price>'
    note: 'The attribute and the text cannot both be the value of price, so the text goes under #text.'
options:
  - name: Indentation
    description: 2 spaces (default), 4 spaces or Compact.
  - name: Attribute prefix
    description: '@ (default), _ or None. With None, a name used twice is handled as described below.'
  - name: Text content key
    description: '#text (default), $text or text.'
  - name: Child elements
    description: Array when repeated (default), or Always arrays for every child element.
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
    description: 'The text contains half of a surrogate pair, which is not valid Unicode.'
  - code: INPUT_INVALID_UTF8
    description: 'Invalid UTF-8 bytes in uploaded file.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 10 MiB.'
  - code: INPUT_TOO_DEEP
    description: 'Elements are nested more than 2,500 levels deep.'
  - code: INPUT_TOO_COMPLEX
    description: 'The file has more than 500,000 nodes, or one element has more than 10,000 attributes.'
  - code: OUTPUT_TOO_LARGE
    description: 'The result would be larger than 20 MiB.'
  - code: INPUT_BOM_STRIPPED
    description: 'Info. An invisible byte order mark was removed from the start.'
  - code: XML_JSON_LOSSY_CONVERSION
    description: 'Warning. JSON has no place for something in this file: a comment, a processing instruction, a CDATA mark, or the order of mixed text and elements.'
  - code: XML_JSON_KEY_RENAMED
    description: 'Warning. An attribute or text would have had the same key as another value, so it got the @ prefix or the #text key.'
faq:
  - question: Why is a list sometimes an object?
    answer: 'With one item element the converter sees no repetition and writes a single value. Choose Always arrays if your code expects a list in every case.'
  - question: Why are numbers in quotes?
    answer: 'XML has only text. Turning 007 into 7 or 1.50 into 1.5 would change data, so convert types in your own code where you know them.'
  - question: Are namespaces resolved?
    answer: 'No. The prefix stays part of the key, as in x:item, and xmlns declarations appear as attributes.'
  - question: Which constructs are lost?
    answer: 'Comments, processing instructions, CDATA markers, the position of text between tags, and the order of interleaved elements. A warning names the ones that occurred.'
relatedGuideIds:
  - fix-xml-errors
  - large-numbers-in-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Choosing the mapping

Pick **Always arrays** when a program reads the result, so that one item and ten items have the same shape.

With the prefix **None**, an attribute and a child element can have the same name, as in `<a id="1"><id>2</id></a>`. A JSON object should not hold the same key twice, so the element keeps `id`, the attribute becomes `@id`, and a warning names the change. Text is handled the same way: it moves to `#text` when its key is already taken.

For the reverse, see [JSON to XML](/json-to-xml). The two tools use similar conventions, but a round trip does not restore every detail.

## Conversion troubleshooting

**Words have run together or moved.** With mixed content such as `<p>Hello <b>big</b> world</p>`, the text parts are joined under `#text` and the `b` value is stored separately.

**A DOCTYPE is refused.** Remove it and replace any custom entity with its text.

**The XML is rejected.** The [XML Validator](/xml-validator) explains the message and jumps to the position.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Nesting | `2,500` levels |
| Nodes | `500,000` |
| Generated JSON | `20 MiB` |

Conversion happens in your browser. The XML and the JSON are not sent to our servers.
