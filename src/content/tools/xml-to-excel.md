---
headings:
  definition: "From a tree to a sheet"
  steps: "How to convert XML to Excel"
  examples: "Records as rows"
showExampleSizes: false
definition: "The element that repeats in your XML becomes the rows of one sheet, with a bold header row and filter buttons.\n\nNumbers and ISO dates arrive as numbers and dates. A value such as 02139 stays text, so no zero is lost."
steps:
  - "Paste the XML, or drop an .xml file."
  - "Give the sheet a name if you like."
  - "Check the preview."
  - "Download the .xlsx file."
examples:
  - title: "Stock list"
    input: "<stock>\n  <item sku=\"00172\"><name>Lamp</name><price>24.50</price><added>2026-03-01</added></item>\n  <item sku=\"00173\"><name>Desk</name><price>119</price><added>2026-04-12</added></item>\n</stock>"
    note: "The sku keeps its leading zeros, price becomes a number and added a date."
options:
  - name: "Sheet name"
    description: "Empty uses the name of the repeating element."
  - name: "Numbers and dates"
    description: "On by default."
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
  - code: CSV_FORMULA_INJECTION
    description: 'Warning. A header or cell starts with =, +, - or @, which a spreadsheet may run as a formula. Check the cells or turn on Protect formulas.'
  - code: CSV_NO_RECORDS
    description: The input has only blank lines.
  - code: CSV_UNTERMINATED_QUOTE
    description: A field starts with a quote that is never closed.
  - code: CSV_TEXT_AFTER_QUOTE
    description: Text follows a closing quote before the next delimiter.
  - code: CSV_DELIMITER_DETECTED
    description: 'Info. Names the separator that was found when it is not a comma.'
  - code: XLSX_TOO_MANY_COLUMNS
    description: A row has more columns than an Excel sheet. The wrong delimiter is the usual reason.
  - code: XLSX_CELL_TOO_LONG
    description: One value is longer than an Excel cell allows.
  - code: XLSX_SHEET_NAME_CHANGED
    description: 'Info. The sheet name had characters that Excel refuses, or was too long.'
  - code: XML_TABLE_ELEMENT
    description: "Info. Names the element that became the rows."
  - code: XLSX_TOO_MANY_ROWS
    description: "More rows than a sheet holds."
  - code: XLSX_KEPT_AS_TEXT
    description: "Info. A value would lose digits as a number, so it is text."
  - code: OUTPUT_TOO_LARGE
    description: "The result would be too large for the browser."
faq:
  - question: "Do I need Excel?"
    answer: "No. The file also opens in LibreOffice and Google Sheets."
  - question: "Can I get several sheets?"
    answer: "No, one table per file. Convert each part on its own."
  - question: "Do you receive a copy of the XML?"
    answer: "No. The workbook is made in your browser."
relatedGuideIds: [fix-xml-errors]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## XML to Excel troubleshooting

**Only one row.** No element repeats in the file, so there is one record.

Formatting from the XML, such as colors, does not exist in a workbook made this way. For plain text, use [XML to CSV](/xml-to-csv).

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `25 MB` |

Everything happens in your browser. Nothing you paste or drop is sent to our servers.
