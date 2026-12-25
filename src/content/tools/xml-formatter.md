---
headings:
  definition: What does formatting XML change?
  steps: How to format XML
  examples: Compact XML and the indented result
  options: Indentation options
showExampleSizes: false
definition: |-
  XML from a server often arrives on one line. XML Formatter puts each child element on its own line and indents it, so that you can see what is inside what.

  Text is left alone when an element mixes words and tags, holds only text, or carries xml:space="preserve". The tool also checks that the document is well formed.
steps:
  - Paste XML into Input XML, or upload an .xml file.
  - Choose 2 spaces, 4 spaces or Tab under Indentation.
  - The indented document appears on the right. A file above 512 KiB is formatted when you select Format XML.
  - Copy or download the result, or jump to the line named in an error.
examples:
  - title: An order on one line
    input: '<order id="7"><items><item sku="A1"><name>Mug</name><qty>2</qty></item></items><!--paid--><note/></order>'
    note: 'Each level moves in by two spaces. The comment stays where it was, and Mug and 2 remain on the same line as their tags.'
  - title: A sentence with inline tags
    input: '<notice><body>Please <b>restart</b> the <i>worker</i>.</body><code><![CDATA[a < b]]></code></notice>'
    note: 'The body element mixes text and tags, so it is not broken into lines. The CDATA section is copied as it is.'
options:
  - name: Indentation
    description: 2 spaces (default), 4 spaces or a tab for each level.
errorReference:
  - code: XML_EMPTY_INPUT
    description: 'There is no XML here, only spaces or line breaks.'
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
    description: 'The input is larger than 10 MiB.'
  - code: INPUT_TOO_DEEP
    description: 'Elements are nested more than 2,500 levels deep.'
  - code: INPUT_TOO_COMPLEX
    description: 'The file has more than 500,000 elements, texts and comments, or one element has more than 10,000 attributes.'
  - code: OUTPUT_TOO_LARGE
    description: 'The result would be larger than 20 MiB.'
  - code: INPUT_BOM_STRIPPED
    description: 'Info. An invisible byte order mark was removed from the start.'
faq:
  - question: Why is my DOCTYPE refused?
    answer: 'The tool does not process DTDs or the entities they define. That rules out entity expansion attacks and requests for external files. Remove the DOCTYPE line and try again.'
  - question: Does it check the file against an XSD?
    answer: 'No. It checks XML syntax and namespace prefixes. Whether an element is allowed in a certain place is a question for a schema validator.'
  - question: Will formatting change what my program reads?
    answer: 'It can. Between elements it adds line breaks and spaces, which a parser reports as text unless told to ignore them. Keep the original if the exact bytes matter, for example for a signature.'
  - question: Are attributes reordered?
    answer: 'No. They stay in their order on the same line as the tag. Extra spaces between them are reduced to one.'
relatedGuideIds: [fix-xml-errors]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## One case to check

An element that holds only child elements and spaces is treated as layout. In `<li><em>New</em> <a href="/x">guide</a></li>` the space between the two children is replaced by a line break and indentation. If that space has to stay exactly as it is, mark the element with `xml:space="preserve"` before formatting.

To shrink a file again, use the [XML Minifier](/xml-minifier). To check without changing anything, use the [XML Validator](/xml-validator).

## Formatting troubleshooting

**A closing tag does not match.** A tag before the reported line was probably left open. Names are case-sensitive, so `</UL>` does not close `<ul>`.

**"The prefix is not declared".** A fragment cut from a larger file has lost the `xmlns` declaration on its parent. Add it to the top element.

**`&nbsp;` is rejected.** XML knows only `&amp;`, `&lt;`, `&gt;`, `&quot;` and `&apos;`. Write `&#160;` instead.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Nesting | `2,500` levels |
| Nodes | `500,000` |
| Generated XML | `20 MiB` |

The document is parsed in your browser and is not sent to our servers. No external file that it refers to is fetched.
