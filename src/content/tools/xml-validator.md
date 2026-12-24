---
headings:
  definition: What does well formed mean?
  steps: How to validate an XML file
  examples: Documents that pass
  options: Validation options
showExampleSizes: false
definition: |-
  A parser stops at the first broken rule of XML syntax, often with a message that is hard to place. XML Validator shows that first error with its line and column and takes you there.

  It checks that the document is well formed, including namespace prefixes. It does not check it against a DTD or an XSD.
steps:
  - Paste the document into Input XML, or upload an .xml file.
  - Select Validate XML, or press Ctrl+Enter (⌘+Enter on a Mac).
  - If there is an error, select the line and column to jump to it.
  - Fix it and validate again, because later errors appear one at a time.
examples:
  - title: A feed with a namespace
    input: |
      <feed xmlns:m="urn:m">
        <m:entry id="1"/>
        <m:entry id="2"/>
      </feed>
    note: 'The report names the root element and counts three elements and three attributes, including the namespace declaration.'
  - title: Entities and CDATA
    input: '<entry><value>&#x3A9; &amp; &lt;ok&gt;</value><![CDATA[a < b && c]]></entry>'
    note: 'Numeric references and the five built-in entities are accepted. Inside CDATA, < and & need no escaping.'
options:
  - name: Auto-process on input
    description: Off on first visit. Validates again shortly after you stop typing.
errorReference:
  - code: XML_EMPTY_INPUT
    description: 'Input is empty or whitespace only.'
  - code: XML_INVALID_DECLARATION
    description: 'Malformed XML declaration or declaration not starting at byte 0.'
  - code: XML_INVALID_COMMENT
    description: 'Unterminated comment, "--" inside comment body, or trailing "-" before "-->".'
  - code: XML_INVALID_PI
    description: 'Invalid processing instruction name or missing closing "?>".'
  - code: XML_DTD_UNSUPPORTED
    description: 'DOCTYPE declarations and DTD/ENTITY constructs are rejected locally for security.'
  - code: XML_UNCLOSED_CDATA
    description: 'CDATA section missing closing "]]>".'
  - code: XML_INVALID_CDATA_END
    description: 'Literal "]]>" appears outside a CDATA block.'
  - code: XML_INVALID_NAME
    description: 'Element or attribute name violates XML 1.0 QName rules.'
  - code: XML_INVALID_ATTRIBUTE
    description: 'Unquoted or malformed attribute, missing whitespace, or raw "<" inside attribute value.'
  - code: XML_DUPLICATE_ATTRIBUTE
    description: 'Duplicate attribute or duplicate expanded namespace attribute.'
  - code: XML_UNBOUND_NAMESPACE
    description: 'Undeclared namespace prefix or invalid xml/xmlns binding.'
  - code: XML_UNKNOWN_ENTITY
    description: 'Undeclared named entity without DTD support.'
  - code: XML_INVALID_ENTITY_REF
    description: 'Invalid numeric character reference or disallowed XML 1.0 character.'
  - code: XML_INVALID_CHARACTER
    description: 'Character disallowed in XML 1.0 (control characters, FFFE, FFFF).'
  - code: XML_TAG_MISMATCH
    description: 'Closing tag does not match the current open element.'
  - code: XML_UNCLOSED_TAG
    description: 'Opening tag unclosed at end of input.'
  - code: XML_MULTIPLE_ROOTS
    description: 'More than one top-level root element.'
  - code: XML_MISSING_ROOT
    description: 'No root element present.'
  - code: XML_UNEXPECTED_CONTENT
    description: 'Non-whitespace character data outside the root element.'
  - code: XML_UNEXPECTED_EOF
    description: 'Unexpected end of document.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a surrogate pair, which is not valid Unicode.'
  - code: INPUT_INVALID_UTF8
    description: 'Malformed UTF-8 bytes in uploaded file.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 10 MiB.'
  - code: INPUT_TOO_DEEP
    description: 'Elements are nested more than 2,500 levels deep.'
  - code: INPUT_TOO_COMPLEX
    description: 'More than 500,000 nodes or 10,000 attributes on one tag.'
  - code: INPUT_BOM_STRIPPED
    description: 'Info. An invisible byte order mark was removed from the start.'
faq:
  - question: My file passes here but the application rejects it. Why?
    answer: 'The application probably checks it against a schema: a required element is missing, or a value has the wrong type. Use a validator that reads your XSD.'
  - question: Why is only one error shown?
    answer: 'After a syntax error the rest of the document cannot be read reliably, so further messages would often be false.'
  - question: Can I validate HTML with it?
    answer: 'Only if the page is written as XHTML. Ordinary HTML allows things XML forbids, such as <br> without a closing slash.'
  - question: Does a BOM make the file invalid?
    answer: 'No. A byte order mark at the start is removed before parsing, and a note says so.'
relatedGuideIds: [fix-xml-errors, svg-not-showing]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Five errors and their fixes

| Text | Problem | Fix |
| --- | --- | --- |
| `<a href="/s?q=1&page=2"/>` | A bare `&` | Write `&amp;` |
| `<a width=10/>` | Value without quotes | `width="10"` |
| `<ul></UL>` | Names differ in case | `</ul>` |
| `<a/><b/>` | Two root elements | Wrap both in one |
| `<m:entry/>` | Prefix never declared | Add `xmlns:m="..."` |

Once the file passes, you can indent it with the [XML Formatter](/xml-formatter) or turn it into JSON with [XML to JSON](/xml-to-json).

## Validator troubleshooting

**The column points at a place that looks correct.** The mistake is often earlier: an unclosed tag is noticed only when a different closing tag arrives.

**"XML declaration may only appear at byte 0".** Something precedes `<?xml`, often a blank line added by a script.

**A comment is rejected.** XML does not allow `--` inside a comment.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Automatic processing | Up to `512 KiB` |
| Nesting | `2,500` levels |
| Nodes | `500,000` |

Validation runs locally. The document is not sent to our servers, and no DTD or schema is downloaded.
