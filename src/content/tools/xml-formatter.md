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
  - Select Format XML, or press Ctrl+Enter (⌘+Enter on a Mac).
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
    description: 'Input is empty or contains whitespace only. Provide an XML document with a root element.'
  - code: XML_INVALID_DECLARATION
    description: 'Malformed XML declaration or <?xml ...?> appearing after whitespace, comments, or elements.'
  - code: XML_INVALID_COMMENT
    description: 'Unterminated comment, "--" inside a comment body, or comment ending with "--->".'
  - code: XML_INVALID_PI
    description: 'Malformed or unclosed processing instruction target.'
  - code: XML_DTD_UNSUPPORTED
    description: 'DOCTYPE declarations and DTD/ENTITY constructs are rejected locally; external entities are never retrieved.'
  - code: XML_UNCLOSED_CDATA
    description: 'CDATA section missing closing "]]>".'
  - code: XML_INVALID_CDATA_END
    description: 'Literal "]]>" appears outside a CDATA section in element character data.'
  - code: XML_INVALID_NAME
    description: 'Element or attribute name breaks XML 1.0 QName rules.'
  - code: XML_INVALID_ATTRIBUTE
    description: 'Malformed attribute syntax, unquoted value, missing whitespace between attributes, or raw "<" inside an attribute value.'
  - code: XML_DUPLICATE_ATTRIBUTE
    description: 'Two attributes on the same element share a raw or namespace-expanded name.'
  - code: XML_UNBOUND_NAMESPACE
    description: 'Namespace prefix is undeclared or uses reserved xml/xmlns bindings illegally.'
  - code: XML_UNKNOWN_ENTITY
    description: 'Undeclared named entity reference. Without DTD loading, only XML 1.0 predefined entities (&amp;, &lt;, &gt;, &quot;, &apos;) and numeric references are allowed.'
  - code: XML_INVALID_ENTITY_REF
    description: 'Malformed numeric character reference or code point disallowed in XML 1.0 (such as &#0;).'
  - code: XML_INVALID_CHARACTER
    description: 'Disallowed control character or invalid XML 1.0 Unicode scalar value.'
  - code: XML_TAG_MISMATCH
    description: 'Closing tag does not match the currently open element.'
  - code: XML_UNCLOSED_TAG
    description: 'An open element was never closed before the end of input.'
  - code: XML_MULTIPLE_ROOTS
    description: 'Document contains more than one root element.'
  - code: XML_MISSING_ROOT
    description: 'Document has prolog comments or processing instructions but no root element.'
  - code: XML_UNEXPECTED_CONTENT
    description: 'Non-whitespace character data or CDATA appears outside the root element.'
  - code: XML_UNEXPECTED_EOF
    description: 'Input ended unexpectedly inside a tag or declaration.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a surrogate pair, which is not valid Unicode.'
  - code: INPUT_INVALID_UTF8
    description: 'Uploaded file contains malformed UTF-8 byte sequences.'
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

**"Unbound namespace prefix".** A fragment cut from a larger file has lost the `xmlns` declaration on its parent. Add it to the top element.

**`&nbsp;` is rejected.** XML knows only `&amp;`, `&lt;`, `&gt;`, `&quot;` and `&apos;`. Write `&#160;` instead.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Nesting | `2,500` levels |
| Nodes | `500,000` |
| Generated XML | `20 MiB` |

The document is parsed in your browser and is not sent to our servers. No external file that it refers to is fetched.
