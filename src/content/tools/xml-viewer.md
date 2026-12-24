---
headings:
  definition: What does the tree show?
  steps: How to open an XML file
  examples: XML and its tree
showExampleSizes: false
definition: |-
  Large XML files are hard to read because every value sits between two tags. Here each element is one row that you can open and close, with its text or attributes next to its name.

  Select a row to see its XPath. You can copy that path, the value, or the piece of XML behind the row.
steps:
  - Upload an .xml file or paste the document into Input XML.
  - Select View XML Tree, or press Ctrl+Enter (⌘+Enter on a Mac). The root element opens.
  - Select a row with a triangle to open or close it, or choose Expand level to open one more level everywhere.
  - Type in the filter box to keep only the rows whose name, value or path matches.
  - Select a row, then Copy XPath, Copy value or Copy XML.
examples:
  - title: A shipment with two parcels
    input: |
      <?xml version="1.0" encoding="UTF-8"?>
      <shipment id="S-204">
        <!-- packed 14 March -->
        <parcel weight="1.2"><city>Oslo</city></parcel>
        <parcel weight="0.4"><city>Bergen</city></parcel>
        <note><![CDATA[Ring <twice>]]></note>
      </shipment>
    note: 'This is a text version of the tree, with the XPath of each row in brackets. The second city is /shipment/parcel[2]/city. The XML declaration is shown, but XPath cannot select it.'
  - title: A sitemap with a default namespace
    input: '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://example.com/</loc></url><url><loc>https://example.com/about</loc></url></urlset>'
    note: 'The xmlns attribute puts every element in a namespace, so /urlset/url would find nothing. The path compares local names instead.'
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
    description: 'More than 500,000 nodes, 10,000 attributes on one tag, or 500,000 rows in the tree.'
  - code: INPUT_BOM_STRIPPED
    description: 'Info. An invisible byte order mark was removed from the start.'
faq:
  - question: Can I edit the XML in the tree?
    answer: 'No. The tree is for reading. Change the text in Input XML and select View XML Tree again.'
  - question: Which file types can I open?
    answer: 'Any well-formed XML, whatever the extension: RSS and Atom feeds, sitemaps, SVG, XSD, WSDL, SOAP messages and Maven pom.xml files. A .docx or .xlsx file is a ZIP archive, so extract the XML from it first.'
  - question: How do I open an XML file that my browser shows as plain text?
    answer: 'Upload it here. Browsers show a tree only when the server sends the file as XML, and they drop it when a stylesheet or a syntax error gets in the way.'
  - question: Does the viewer load a stylesheet, schema or DTD?
    answer: 'No. An xml-stylesheet instruction is shown as a row and is not followed. A document with a DOCTYPE is refused.'
relatedGuideIds: [fix-xml-errors]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
---

## What each row means

| Row | Shows |
| --- | --- |
| `element` | Its text, or its attributes and the number of child elements |
| `attribute` | The name with `@` in front, and the value |
| `namespace` | An `xmlns` declaration |
| `text` and `cdata` | Text that stands next to elements, or a CDATA section |
| `comment` and `instruction` | A comment, or a processing instruction such as `<?xml-stylesheet ?>` |
| `declaration` | The `<?xml ?>` line |

Values are decoded, so `&amp;` appears as `&`. **Copy XML** returns the original characters. Spaces and line breaks that only indent the document are left out of the tree.

## Using the XPath in your code

The path selects one node and starts at the root. A number such as `[2]` appears only when the element has siblings that the same step would match. XPath counts from 1.

**No prefix.** If a parent declares `xmlns="..."`, a plain name does not match in XPath 1.0. The viewer writes `*[local-name()='loc']`, which works without any setup.

**With a prefix.** A path such as `/soap:Envelope/soap:Body` needs the prefix registered in your code. With lxml in Python, pass `namespaces={"soap": "http://schemas.xmlsoap.org/soap/envelope/"}` to `xpath()`.

The numbers depend on the order of the document. For a script that has to survive changes, replace them with a condition, such as `/shipment/parcel[@weight='0.4']/city`.

## Keys for moving through the rows

| Key | Action |
| --- | --- |
| `↓` and `↑` | Next or previous visible row |
| `→` and `←` | Open or close an element |
| `Home` and `End` | First or last visible row |

## Troubleshooting the XML tree

**An element seems to be missing.** Only the root is open at the start, and the list stops after 500 rows. Filter by its name, or select **Load 500 more** at the end.

**A path in the filter box finds nothing.** The filter compares names only. Type `parcel/city`, without numbers or `local-name()`.

**The copied XML fails in another tool.** Its prefix may be declared on a parent that you did not copy. Add that `xmlns` declaration to the first tag.

**"DOCTYPE declarations and DTD/ENTITY constructs are disabled for local security".** Remove the DOCTYPE line. If the file uses its own entities, replace them with their text.

**The file does not open because of an error.** The message gives the line and column, with a button that takes you there. The [XML Validator](/xml-validator) explains the common errors. To get the whole document as indented text, use the [XML Formatter](/xml-formatter).

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Automatic processing | Up to `512 KiB` |
| Rows | `500,000`, attributes included |
| Nesting | `2,500` levels |

Files above `128 KiB` are read in a background thread that stops after `30 s`. A row shows at most 300 characters of a long value, and **Copy value** returns all of it.

The document is read in your browser and is not sent to our servers. **Reset session** clears the text, the tree and the filter.
