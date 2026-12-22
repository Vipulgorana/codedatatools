---
definition: Validate XML syntax locally in your browser without sending documents to a server. XML Validator checks XML 1.0 well-formedness and Namespaces in XML 1.0, pinpointing the first syntax error with 1-based line, Unicode code-point column, and direct editor jump. It checks syntax only, not XSD or DTD schemas.
steps:
  - Paste XML into Input XML, drop or upload an .xml file, or click Sample.
  - Click Validate XML or press Ctrl/⌘+Enter.
  - Review the validation report (root tag, element count, attribute count, depth) or click Jump to line/column on errors.
examples:
  - title: Check XML 1.0 well-formedness and namespaces
    input: |
      <?xml version="1.0" encoding="UTF-8"?>
      <catalog xmlns:bk="urn:books">
        <bk:book id="101"><title>Clean XML</title></bk:book>
      </catalog>
    note: Well-formed documents report element counts, attributes, and nesting depth clearly separated from schema checks.
  - title: Validate comments, CDATA, and numeric character references
    input: '<entry><!-- safe comment --><value>&#x03A9; &amp; &lt;ok&gt;</value><![CDATA[raw <tag>]]></entry>'
    note: Predefined XML entities and valid Unicode references pass without DTD loading.
options:
  - name: Auto-process on input
    description: Disabled on first load. Enable to validate as you type up to 512 KiB.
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
    description: 'Unpaired UTF-16 surrogate in input text.'
  - code: INPUT_INVALID_UTF8
    description: 'Malformed UTF-8 bytes in uploaded file.'
  - code: INPUT_TOO_LARGE
    description: 'Exceeds the 10 MiB input cap.'
  - code: INPUT_TOO_DEEP
    description: 'Element depth exceeds 2,500.'
  - code: INPUT_TOO_COMPLEX
    description: 'More than 500,000 nodes or 10,000 attributes on one tag.'
  - code: INPUT_BOM_STRIPPED
    description: 'Info notice: leading UTF-8 BOM stripped.'
faq:
  - question: What is the difference between XML well-formedness and schema validation?
    answer: Well-formedness verifies structural XML 1.0 rules (matching tags, valid names, quoted attributes, escaped < and &, bound namespace prefixes, single root). Schema validation checks element names, data types, and cardinality against an XSD, DTD, or RelaxNG grammar, which this tool does not run.
  - question: Does XML Validator retrieve external DTDs or entities?
    answer: No. All checks execute strictly in local browser memory with DOCTYPE and external entity resolution disabled to prevent Billion Laughs expansion and external requests.
  - question: 'Why is &nbsp; an error in XML when it works in HTML?'
    answer: 'XML predefines only five named entities: &amp;, &lt;, &gt;, &quot; and &apos;. Names such as &nbsp; come from HTML and would need a DTD, which this tool does not load. Use the numeric reference &#160; instead.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Catching unclosed tags, duplicate namespace-qualified attributes, or unescaped `&`/`<` characters before parsing feeds in production services.
- Verifying exported XML files obey XML 1.0 character and namespace rules locally without uploading sensitive payloads.

## Common errors and troubleshooting

- **Bare ampersand (`XML_INVALID_ENTITY_REF`):** Write `&` as `&amp;`, which is commonly missed in URLs.
- **Unquoted attribute (`XML_INVALID_ATTRIBUTE`):** HTML allows `width=10`, but XML requires `width="10"`.
- **Multiple roots (`XML_MULTIPLE_ROOTS`):** Wrap the fragments in one parent element.

## Limits and resource protection

- Runs fail-fast well-formedness checks locally (`10 MiB` hard limit, Web Worker above `128 KiB`, `2,500` nesting depth, `500,000` nodes, `30 s` timeout). No XSD/DTD schema checking or external network lookups occur.
