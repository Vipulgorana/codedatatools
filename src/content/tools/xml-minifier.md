---
definition: Minify XML online locally in your browser without sending files to a server. XML Minifier validates XML 1.0 well-formedness and removes non-significant structural indentation between element-only tags while preserving leaf text, CDATA sections, processing instructions, mixed-content whitespace, and xml:space="preserve" regions.
steps:
  - Paste formatted XML into Input XML, drop or upload an .xml file, or click Sample.
  - Optionally enable Remove comments if you want <!-- ... --> comments stripped (comments stay by default).
  - Click Minify XML or press Ctrl/⌘+Enter.
  - Compare UTF-8 input vs. output byte sizes in the status bar, then Copy or Download.
examples:
  - title: Minify formatted XML while preserving leaf text and mixed content
    input: |
      <doc>
        <!-- keep comment -->
        <item   a="1"  b="2" >
          <msg>  keep spaces  </msg>
          <p>Hello <b>world</b> <i>again</i></p>
        </item>
      </doc>
    note: Indentation between element-only container tags disappears, while spaces inside <msg> and <p> stay unchanged.
  - title: Preserve xml:space="preserve" and CDATA sections verbatim
    input: |
      <root>
        <code xml:space="preserve">
          let x = 1;
        </code>
        <raw><![CDATA[  <a>keep</a>  ]]></raw>
      </root>
    note: Protected whitespace regions are never collapsed.
options:
  - name: Remove comments
    description: Off by default to avoid deleting documentation comments unexpectedly. Enable to strip XML <!-- ... --> comments from the minified output.
  - name: Auto-process on input
    description: Off on first load. When enabled, minifies after edits up to 512 KiB.
errorReference:
  - code: XML_EMPTY_INPUT
    description: 'Input contains no XML document.'
  - code: XML_INVALID_DECLARATION
    description: 'Malformed XML declaration or declaration not starting at byte 0.'
  - code: XML_INVALID_COMMENT
    description: 'Unterminated comment or invalid "--" inside comment body.'
  - code: XML_INVALID_PI
    description: 'Invalid processing instruction syntax.'
  - code: XML_DTD_UNSUPPORTED
    description: 'DOCTYPE declarations and DTD/ENTITY definitions are disabled for security.'
  - code: XML_UNCLOSED_CDATA
    description: 'CDATA section missing closing "]]>".'
  - code: XML_INVALID_CDATA_END
    description: 'Literal "]]>" found in element text outside CDATA.'
  - code: XML_INVALID_NAME
    description: 'Invalid XML 1.0 QName.'
  - code: XML_INVALID_ATTRIBUTE
    description: 'Invalid or unquoted attribute, or literal "<" inside attribute value.'
  - code: XML_DUPLICATE_ATTRIBUTE
    description: 'Duplicate attribute name or namespace-expanded attribute on an element.'
  - code: XML_UNBOUND_NAMESPACE
    description: 'Undeclared namespace prefix or invalid reserved xml/xmlns binding.'
  - code: XML_UNKNOWN_ENTITY
    description: 'Undeclared named entity without DTD support.'
  - code: XML_INVALID_ENTITY_REF
    description: 'Invalid numeric character reference or disallowed XML 1.0 code point.'
  - code: XML_INVALID_CHARACTER
    description: 'Disallowed XML 1.0 character.'
  - code: XML_TAG_MISMATCH
    description: 'Closing tag does not match opening tag.'
  - code: XML_UNCLOSED_TAG
    description: 'Unclosed opening tag at end of input.'
  - code: XML_MULTIPLE_ROOTS
    description: 'Multiple root elements in one document.'
  - code: XML_MISSING_ROOT
    description: 'No root element present.'
  - code: XML_UNEXPECTED_CONTENT
    description: 'Non-whitespace character data outside the root element.'
  - code: XML_UNEXPECTED_EOF
    description: 'Unexpected end of document inside markup.'
  - code: INPUT_INVALID_UNICODE
    description: 'Unpaired UTF-16 surrogate in pasted text.'
  - code: INPUT_INVALID_UTF8
    description: 'Invalid UTF-8 byte sequence in uploaded file.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the application-enforced 10 MiB cap.'
  - code: INPUT_TOO_DEEP
    description: 'Nesting exceeds 2,500 levels.'
  - code: INPUT_TOO_COMPLEX
    description: 'Node count exceeds 500,000 nodes or attribute count exceeds 10,000 per tag.'
  - code: OUTPUT_TOO_LARGE
    description: 'Output exceeds the 20 MiB cap.'
  - code: INPUT_BOM_STRIPPED
    description: 'Info notice: leading UTF-8 BOM stripped.'
faq:
  - question: What whitespace does XML Minifier remove vs. preserve?
    answer: Only structural indentation between container elements and extra whitespace inside tag attribute lists are removed. Mixed-content whitespace, leaf text content, CDATA, and xml:space="preserve" blocks stay intact because whitespace inside them can affect downstream rendering or parsing.
  - question: Are XML comments removed automatically?
    answer: No. Comments stay preserved by default; enable Remove comments only when you explicitly want them stripped.
  - question: 'Does XML Minifier rewrite <item></item> as <item/>?'
    answer: 'No. Empty elements keep the form used in the input. The two forms are equivalent in XML, but some consumers treat them differently, so the minifier only removes whitespace and, if you ask for it, comments.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Shrinking verbose XML feeds, sitemaps, configuration manifests, or test fixtures without modifying character data.
- Checking well-formedness before embedding compact XML payloads into transport wrappers.

## Conservative preservation rules

Without a schema or DTD, it is unsafe to strip whitespace inside mixed content (`<p><b>A</b> <i>B</i></p>`) or text-bearing elements. XML Minifier preserves all such regions verbatim.

## Common errors and troubleshooting

- **Little size reduction:** Whitespace inside text and mixed content is kept, so documents that are mostly prose shrink only slightly.
- **Declaration error (`XML_INVALID_DECLARATION`):** Remove any blank line or space before `<?xml`.

## Limits and resource protection

- Runs locally in browser memory (`10 MiB` hard input limit, Web Worker above `128 KiB`, `2,500`-level nesting cap, `500,000` nodes, `30 s` timeout). No external DTDs or entity fetches run.
