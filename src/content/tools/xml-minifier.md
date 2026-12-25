---
headings:
  definition: 'Smaller XML with the same content'
  steps: How to minify XML
  examples: Indented XML and the compact result
  options: Minify options
showExampleSizes: true
definition: |-
  Indentation can make up much of an XML file that was saved for people to read. XML Minifier removes that indentation and the extra spaces inside tags, which leaves a smaller document with the same element tree.

  Without a schema, a tool cannot know whether a space between two tags matters. Check the case below if your XML holds running text.
steps:
  - Paste XML into Input XML, or upload an .xml file.
  - Turn on Remove comments if the receiver does not need them.
  - The short version appears on the right. A file above 512 KiB is processed when you select Minify XML.
  - Compare the byte counts below the editors, then copy or download.
examples:
  - title: An indented settings file
    input: |
      <settings>
        <!-- read at start-up -->
        <cache   enabled="true"
                 size="64" />
        <greeting>  hello  </greeting>
        <tags></tags>
      </settings>
    note: 'The indentation and the extra spaces inside the cache tag go. The spaces around hello are text, so they stay. The comment stays because Remove comments is off.'
  - title: Protected white space
    input: |
      <job>
        <script xml:space="preserve">
          run --all
        </script>
        <raw><![CDATA[  keep  ]]></raw>
      </job>
    note: 'Everything inside the element marked xml:space="preserve" and inside CDATA is copied exactly.'
options:
  - name: Remove comments
    description: Off by default. When on, comments are deleted as well.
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
  - question: Are empty elements rewritten?
    answer: 'No. <tags></tags> stays as two tags and <cache/> stays self-closing. Only the space before /> is removed.'
  - question: Should I minify or compress?
    answer: 'If your server already sends XML with gzip or Brotli, minifying adds only a small gain. It helps more where a size limit applies to the text itself, such as a message queue.'
  - question: Can I undo minification?
    answer: 'You can indent the result again, but the original line breaks are gone and so are removed comments. Keep the source file.'
  - question: Is a signed XML document safe to minify?
    answer: 'No. An XML signature covers the content including white space, so removing it can break verification.'
relatedGuideIds: [fix-xml-errors]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## When a space between tags matters

Look at this sentence written as markup:

<pre tabindex="0"><code>&lt;p&gt;&lt;b&gt;Bold&lt;/b&gt; &lt;i&gt;Italic&lt;/i&gt;&lt;/p&gt;</code></pre>

The space separates two words, so the minifier keeps it. The rule is simple: between two elements on the same line, white space stays. If it contains a line break, it is treated as indentation and removed.

That means a line break between two inline elements goes as well, and their words then run together. Add `xml:space="preserve"` to such an element before minifying, and it is left alone.

An element that also holds real text, as in `<p>Hello <b>you</b></p>`, keeps its spaces.

## Minifier troubleshooting

**The size barely changed.** The file was already compact, most of it is text, or its elements are separated by spaces and not by line breaks.

**Words are joined in the output.** There was a line break between two inline elements. See the case above.

**The declaration is rejected.** `<?xml` has to be the first thing in the file. Remove the blank line or space before it.

To read the result again, use the [XML Formatter](/xml-formatter).

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Nesting | `2,500` levels |
| Nodes | `500,000` |

Your XML is minified on your own device and is not uploaded to our servers.
