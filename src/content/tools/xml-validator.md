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
  - The verdict appears by itself.
  - If there is an error, select the line and column to jump to it.
  - Fix it and look again, because errors appear one at a time.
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
  - name: Update as you type
    description: Validates again shortly after you stop typing.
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
  - code: INPUT_INVALID_UTF8
    description: 'The file is not UTF-8 text. Save it as UTF-8 and upload it again.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 25 MB.'
  - code: INPUT_TOO_DEEP
    description: 'Elements are nested more than 2,500 levels deep.'
  - code: INPUT_TOO_COMPLEX
    description: 'The file has more than 5,000,000 elements, texts and comments, or one element has more than 10,000 attributes.'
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

## Checking XML from the command line

On Linux and macOS, `xmllint --noout file.xml` prints nothing when the file is well formed. Otherwise it names the line, for example `parser error : Opening and ending tag mismatch`. It can report more than one error for one mistake, so fix the first and run it again.

## Validator troubleshooting

**The column points at a place that looks correct.** The mistake is often earlier: an unclosed tag is noticed only when a different closing tag arrives.

**"The XML declaration must be the very first thing in the document".** Something precedes `<?xml`, often a blank line added by a script.

**A comment is rejected.** XML does not allow `--` inside a comment.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `25 MB` |
| Updates as you type | Up to `2 MB` |
| Nesting | `2,500` levels |
| Nodes | `5,000,000` |

Validation runs locally. The document is not sent to our servers, and no DTD or schema is downloaded.
