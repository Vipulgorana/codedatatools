---
headings:
  definition: How is JSON mapped to XML?
  steps: How to convert JSON to XML
  examples: JSON and the XML it becomes
  options: XML output options
showExampleSizes: false
definition: |-
  XML has no arrays and no number type, so a converter has to choose how to write them. Here the document goes inside one root element, each key becomes an element, and list items become item elements. You can choose other names for the root and the items.

  Another system may expect different names or attributes. Check its schema or a sample message before you send the result.
steps:
  - Paste JSON into Input JSON, or upload a .json file.
  - Name the root element and the list items, and choose the XML declaration and whether @ keys become attributes.
  - The XML appears on the right. A document above 512 KiB is converted when you select Convert to XML.
  - Read any notice about renamed keys, then copy or download the XML.
examples:
  - title: Text that needs escaping, and a list
    input: '{"service":"billing & tax <v2>","active":true,"note":null,"tags":["api","fast"]}'
    note: 'The characters & and < are written as entities, null becomes an empty element, and the two tags become two item elements.'
  - title: Keys that are not XML names
    input: '{"first name":"Ada","2":"second","@id":"A-7"}'
    note: 'A space becomes an underscore, and a leading digit or @ gets one in front. A notice tells you that keys were renamed.'
options:
  - name: Indentation
    description: 2 spaces (default), 4 spaces or Compact, which writes the document on one line.
  - name: Root element
    description: The name of the element around everything, root by default.
  - name: List items
    description: The name of the element for each item of a list, item by default. It applies to every list in the document.
  - name: XML declaration
    description: On by default. Turn it off when you paste the result into a larger XML document.
  - name: '@ keys as attributes'
    description: 'A key such as @id with a simple value becomes id="..." on its parent, and #text becomes the text of that element.'
errorReference:
  - code: XML_UNSUPPORTED_CHARACTER
    description: 'A string or key contains a character that XML 1.0 forbids, such as \u0000, \u0007, U+FFFE or half of a surrogate pair.'
  - code: XML_KEY_SANITIZED
    description: 'Info. A key was not a valid XML name, for example because it has a space or starts with a digit. Underscores (_) were used in the element name.'
  - code: XML_NAME_CHANGED
    description: 'Notice (XML still produced). The root or item name you typed is not a valid XML name, for example because it has a space, and was changed as shown.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning. A key repeats in one object, so the element appears twice, in the same order.'
  - code: OUTPUT_TOO_LARGE
    description: 'The result would be larger than 20 MiB.'
  - code: INPUT_TOO_COMPLEX
    description: 'The input has more than 2,000,000 values.'
  - code: INPUT_TOO_DEEP
    description: 'The input is nested more than 2,500 levels deep.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 10 MiB.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character (an unpaired surrogate).'
  - code: INPUT_INVALID_UTF8
    description: 'The file is not UTF-8 text. Save it as UTF-8 and upload it again.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'There is an unexpected character or a special space outside a string.'
  - code: JSON_UNEXPECTED_END
    description: 'The text ends before the JSON is complete.'
  - code: JSON_TRAILING_COMMA
    description: 'There is a comma right before } or ].'
  - code: JSON_MISSING_COMMA
    description: 'A comma is missing between two items or entries.'
  - code: JSON_MISSING_COLON
    description: 'A colon is missing between a key and its value.'
  - code: JSON_EXPECTED_KEY
    description: 'A key has no double quotes around it.'
  - code: JSON_INVALID_NUMBER
    description: 'This is not a valid JSON number.'
  - code: JSON_INVALID_ESCAPE
    description: 'A backslash is followed by a character that JSON does not allow there.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'A string contains a real line break or tab. Write \n or \t instead.'
  - code: JSON_UNTERMINATED_STRING
    description: 'A string has no closing quote.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'JSON has no comments. Remove them.'
  - code: JSON_TRAILING_CONTENT
    description: 'There is more text after the end of the JSON value.'
faq:
  - question: Can I convert the XML back to the same JSON?
    answer: 'Not exactly. 42 and "42" are written the same way, and so are null and an empty string. A list with one item cannot be told apart from an object with a key named item without extra rules.'
  - question: Can I choose another name instead of item?
    answer: 'Yes. Type it under List items. One name applies to all lists, so orders and tags get the same item element.'
  - question: Does it write namespaces?
    answer: 'No. A colon in a key is replaced, so soap:Body becomes soap_Body. Add the namespace prefix and its declaration by hand.'
  - question: Is the result valid against my XSD?
    answer: 'The tool makes well-formed XML, which only means that the syntax is right. It does not read a schema.'
relatedGuideIds:
  - fix-invalid-json
  - large-numbers-in-json
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## Writing attributes

Some systems expect values as attributes. Name those keys with a leading `@` and turn on **@ keys as attributes**. This input

<pre tabindex="0"><code>{"line":{"@sku":"X1","#text":"Widget &amp; tax &lt;v2&gt;"}}</code></pre>

then produces `<line sku="X1">Widget &amp; tax &lt;v2&gt;</line>` inside the root.

To check a finished document, use the [XML Validator](/xml-validator). For the other direction, use [XML to JSON](/xml-to-json).

## XML output troubleshooting

**Two keys became the same element.** `a b` and `a_b` are both written as `a_b`. Rename one in the JSON if the difference matters.

**`XML_UNSUPPORTED_CHARACTER`.** A string holds a control character such as `\u0000`, which XML 1.0 cannot contain in any form. Remove it, or encode that value, for example as Base64.

**An `@` key stayed an element.** Its value is an object or a list, and an attribute can only hold simple text.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Nesting | `2,500` levels |
| Generated XML | `20 MiB` |

The XML is produced in your browser. Neither the JSON nor the result is sent to our servers.
