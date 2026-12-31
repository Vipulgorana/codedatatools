---
headings:
  definition: "Which part becomes the table?"
  steps: "How to convert XML to CSV"
  examples: "Orders and books"
showExampleSizes: false
definition: "A CSV file is one flat table, while XML is a tree. This page takes the element that repeats most often in one place and makes each one a row.\n\nAttributes and child elements become columns. Nested ones get a column name with a dot."
steps:
  - "Paste the XML, or drop an .xml file."
  - "Choose the delimiter."
  - "Check which element the note names."
  - "Copy the CSV or download it."
examples:
  - title: "A list of books"
    input: "<library>\n  <book id=\"1\"><title>Dune</title><year>1965</year></book>\n  <book id=\"2\"><title>Emma, a novel</title><year>1815</year></book>\n</library>"
    note: "The id attribute gets the column @id, and the title with a comma is quoted."
options:
  - name: "Delimiter"
    description: "Comma, semicolon or tab."
  - name: "Protect spreadsheets"
    description: "Stops a cell that starts with = from running as a formula."
errorReference:
  - code: XML_EMPTY_INPUT
    description: 'There is no XML here.'
  - code: XML_INVALID_DECLARATION
    description: 'The <?xml …?> line is not written correctly, or something stands before it.'
  - code: XML_INVALID_COMMENT
    description: 'A comment is not closed, or contains two hyphens in a row.'
  - code: XML_INVALID_PI
    description: 'An instruction such as <?name …?> has a wrong name or no end.'
  - code: XML_DTD_UNSUPPORTED
    description: 'The document has a DOCTYPE. It could load other files, so this tool does not read it.'
  - code: XML_UNCLOSED_CDATA
    description: 'A CDATA section has no ]]> at its end.'
  - code: XML_INVALID_CDATA_END
    description: 'The characters ]]> stand in normal text. Write ]]&gt; instead.'
  - code: XML_INVALID_NAME
    description: 'A name starts with a digit or has a character that XML names cannot have.'
  - code: XML_INVALID_ATTRIBUTE
    description: 'An attribute has no value, no quotes or no space before it, or its value contains a <.'
  - code: XML_DUPLICATE_ATTRIBUTE
    description: 'One element has the same attribute twice.'
  - code: XML_UNBOUND_NAMESPACE
    description: 'A prefix is used but never declared with xmlns.'
  - code: XML_UNKNOWN_ENTITY
    description: 'XML does not know this name. It has only &amp;, &lt;, &gt;, &quot; and &apos;. For others such as &nbsp;, use the character or its number.'
  - code: XML_INVALID_ENTITY_REF
    description: 'A reference such as &#0; is incomplete, or stands for a character XML does not allow.'
  - code: XML_INVALID_CHARACTER
    description: 'The text contains a control character that XML does not allow.'
  - code: XML_TAG_MISMATCH
    description: 'A closing tag does not fit the element that is open.'
  - code: XML_UNCLOSED_TAG
    description: 'The document ends while an element is still open.'
  - code: XML_MULTIPLE_ROOTS
    description: 'There is a second root element. XML allows only one.'
  - code: XML_MISSING_ROOT
    description: 'There are only comments or instructions, and no element.'
  - code: XML_UNEXPECTED_CONTENT
    description: 'There is text before or after the root element.'
  - code: XML_UNEXPECTED_EOF
    description: 'The document stops in the middle of a tag.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 25 MB.'
  - code: INPUT_TOO_DEEP
    description: 'Elements are nested more than 2,500 levels deep.'
  - code: INPUT_TOO_COMPLEX
    description: 'The file has more than 5,000,000 elements, texts and comments, or one element has more than 10,000 attributes.'
  - code: INPUT_BOM_STRIPPED
    description: 'Info. An invisible byte order mark was removed from the start.'
  - code: XML_JSON_LOSSY_CONVERSION
    description: 'Warning. JSON has no place for something in this file: a comment, a processing instruction, a CDATA mark, or the order of mixed text and elements.'
  - code: XML_JSON_KEY_RENAMED
    description: 'Warning. An attribute or text would have had the same key as another value, so it got the @ prefix or the #text key.'
  - code: XML_TABLE_ELEMENT
    description: "Info. Names the element that became the rows."
  - code: CSV_FORMULA_INJECTION
    description: "Warning. A cell starts like a formula."
  - code: OUTPUT_TOO_LARGE
    description: "The result would be too large for the browser."
faq:
  - question: "What if the XML has two lists?"
    answer: "The longest list becomes the table. Delete the other part first if you want that one."
  - question: "Are lists inside a row kept?"
    answer: "They stay in one cell as JSON text."
  - question: "Does the XML get uploaded?"
    answer: "No. It is read in your browser."
relatedGuideIds: [fix-xml-errors]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## XML to CSV troubleshooting

**Only one row.** No element repeats, so the single record is one row. Check that the file holds several records.

**Columns with @ in the name** come from attributes. Rename them in the header line if a program needs other names.

For a spreadsheet file instead, use [XML to Excel](/xml-to-excel).

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `25 MB` |

Everything happens in your browser. Nothing you paste or drop is sent to our servers.
