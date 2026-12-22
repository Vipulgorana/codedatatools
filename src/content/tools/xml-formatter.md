---
definition: Format XML online locally in your browser without sending files to a server. XML Formatter checks XML 1.0 well-formedness and Namespaces, indents container elements with 2 spaces, 4 spaces, or tabs, and preserves declarations, comments, processing instructions, CDATA, mixed content, and xml:space="preserve" text verbatim.
steps:
  - Paste XML into Input XML, upload an .xml file, or click Sample.
  - Choose 2 spaces (default), 4 spaces, or Tab indentation from the toolbar (or inside Options on small screens).
  - Click Format XML or press Ctrl/⌘+Enter (or enable Auto-process on input for files up to 512 KiB).
  - Review the formatted output, inspect any well-formedness error line and column, or use Copy and Download.
examples:
  - title: Format a compact XML payload with namespaces and CDATA
    input: '<?xml version="1.0" encoding="UTF-8"?><catalog xmlns:ns="urn:ex"><ns:item id="1"><name>Widget</name><note><![CDATA[raw <text> & amp]]></note></ns:item></catalog>'
    note: XML declaration, namespace prefixes, attributes, and CDATA stay intact while element structure indents.
  - title: Preserve mixed content and xml:space="preserve" conservatively
    input: |
      <doc><p>Hello <b>world</b> and <i>team</i>!</p><pre xml:space="preserve">  line 1
        line 2</pre></doc>
    note: Whitespace inside mixed inline content or xml:space="preserve" regions is never trimmed or re-wrapped.
options:
  - name: Indentation (2 spaces / 4 spaces / Tab)
    description: Controls indentation added between element-only container tags. Defaults to 2 spaces. Never alters text-node whitespace or mixed content.
  - name: Auto-process on input
    description: Disabled on first load. When checked, re-formats automatically after edits up to 512 KiB.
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
    description: 'Pasted text contains an unpaired UTF-16 surrogate.'
  - code: INPUT_INVALID_UTF8
    description: 'Uploaded file contains malformed UTF-8 byte sequences.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the application-enforced 10 MiB limit.'
  - code: INPUT_TOO_DEEP
    description: 'Element nesting exceeds the 2,500-level limit.'
  - code: INPUT_TOO_COMPLEX
    description: 'Node count exceeds 500,000 nodes or an element exceeds 10,000 attributes.'
  - code: OUTPUT_TOO_LARGE
    description: 'Formatted output would exceed the 20 MiB output cap.'
  - code: INPUT_BOM_STRIPPED
    description: 'Info notice: leading UTF-8 BOM was stripped before parsing.'
faq:
  - question: Does XML Formatter change whitespace inside text elements or mixed content?
    answer: No. Leaf element text, CDATA sections, mixed-content paragraphs (such as <p>Hello <b>world</b></p>), and elements with xml:space="preserve" keep their exact whitespace verbatim. Indentation changes apply only between element-only container children.
  - question: Why are DOCTYPE and custom entities rejected?
    answer: To prevent entity-expansion attacks (such as Billion Laughs) and guarantee no external DTD network lookups ever occur, DOCTYPE declarations and custom DTD entities are disabled locally. Standard predefined entities (&amp;, &lt;, &gt;, &quot;, &apos;) and numeric character references (&#...;, &#x...;) work normally.
  - question: Does XML Formatter validate against XSD schemas?
    answer: No. It verifies XML 1.0 well-formedness and Namespaces in XML 1.0 syntax. XSD, DTD, and RelaxNG schema validation are outside scope.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Beautifying single-line SOAP, RSS, Atom, SVG, or Maven/configuration XML payloads for code review.
- Inspecting namespace declarations, processing instructions, and attribute quoting across deeply structured exports.

## Conservative whitespace rules

- **Element-only containers:** Structural whitespace separating child tags, comments, or processing instructions is normalized and indented cleanly.
- **Mixed content and leaf nodes:** If an element mixes child elements with non-whitespace text, or holds text/CDATA only, its whitespace stays untouched because significance cannot be inferred without a schema.
- **`xml:space="preserve"`:** Cascading `xml:space="preserve"` attributes disable indentation changes for the entire subtree until overridden by `xml:space="default"`.

## Common errors and troubleshooting

- **Mismatched tag (`XML_TAG_MISMATCH`):** The closing tag does not match the element that is currently open. Look for a missing closing tag just before the reported position.
- **Undeclared prefix (`XML_UNBOUND_NAMESPACE`):** Fragments often lose the `xmlns:prefix` declaration of their parent. Add it to the root element of the fragment.

## Limits and resource protection

- Runs locally in browser memory (Web Worker above `128 KiB`, `30 s` timeout, `10 MiB` input limit, `2,500`-level nesting cap, `500,000`-node cap, `20 MiB` output cap). DTDs and external entity lookups are disabled.
