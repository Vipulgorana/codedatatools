---
headings:
  definition: What does an entity decoder do?
  steps: How to decode HTML entities
  examples: Encoded text and the decoded result
  options: Attribute decoding
showExampleSizes: false
definition: |-
  Database exports, RSS feeds and CMS fields often hold &amp;rsquo; or &amp;#39; where you expect a punctuation mark. HTML Entity Decoder replaces each reference with its character.

  It uses the HTML standard's list of names and its rules for odd input, so the result matches what a browser would show. Nothing is rendered.
steps:
  - Paste the text into Text with entities, or upload a file.
  - Turn on Attribute value rules if the text came from an attribute.
  - The readable text appears on the right. For more than 512 KiB, select Decode entities.
  - Read any notices, then copy or download the text.
examples:
  - title: A feed description
    input: '&lt;p&gt;Fish &amp; chips &ndash; &pound;5&lt;/p&gt;'
    note: 'The result is markup again, shown as plain text.'
  - title: Escaped twice
    input: '&amp;lt;b&amp;gt;'
    note: 'One pass removes one layer, which leaves &lt;b&gt;. Run the result through again to get the tags.'
options:
  - name: Attribute value rules
    description: Off by default. When on, a name without a semicolon that is followed by = or a letter or digit is left alone, as browsers do inside attributes.
errorReference:
  - code: HTML_ENTITY_LEGACY_NO_SEMICOLON
    description: 'Info. An old entity name such as &copy was decoded although its semicolon is missing.'
  - code: HTML_ENTITY_AMBIGUOUS_ATTRIBUTE
    description: 'Info. A name without a semicolon is followed by = or a letter or digit, so the attribute rules leave it as it is.'
  - code: HTML_ENTITY_MISSING_SEMICOLON
    description: 'Info. A numeric entity had no semicolon at the end. It was decoded anyway, as browsers do.'
  - code: HTML_ENTITY_INVALID_CODEPOINT
    description: 'Info. The number is not a valid character, so the result has U+FFFD (�) in its place, as in a browser.'
  - code: HTML_ENTITY_WINDOWS1252_CODEPOINT
    description: 'Info. Numbers from 128 to 159 are read as Windows-1252 characters, as browsers do. &#128; gives €.'
  - code: HTML_ENTITY_UNKNOWN_NAME
    description: 'Info. HTML has no entity with this name, so it was left as it is.'
  - code: HTML_ENTITY_MALFORMED
    description: 'Info. A numeric entity has no digits, such as &#; or &#x;. It was left as it is.'
  - code: HTML_ENTITY_CONTROL_OR_NONCHAR
    description: 'Info. The number stands for a control character that HTML does not allow. It was decoded as written.'
faq:
  - question: Can decoding run a script hidden in the text?
    answer: 'No. The result is put into a text editor, never into the page. Be careful where you paste it next.'
  - question: What happens to a name that does not exist?
    answer: 'It is left as written and a notice tells you where it is.'
  - question: Why did &#150; become a dash?
    answer: 'Codes 128 to 159 are treated as Windows-1252 characters, because browsers do the same for old documents.'
  - question: Why do I see a diamond with a question mark?
    answer: 'The reference pointed at a number that is not a character, such as 0, so the standard replacement character is used.'
relatedGuideIds: [escape-html]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Query strings inside markup

Old names work without a semicolon. That changes a web address such as this one:

<pre tabindex="0"><code>?a=1&amp;copy=2&amp;region=eu</code></pre>

With the default rules it becomes `?a=1©=2®ion=eu`. With **Attribute value rules** on, it stays as written. Use that setting for anything copied from an `href` or `src`.

To go the other way, use the [HTML Entity Encoder](/html-entity-encoder).

## Decoding troubleshooting

**`%20` and `+` are still there.** Those are URL encoding. Use the [URL Decoder](/url-decoder).

**A non-breaking space looks like a space.** `&nbsp;` decodes to a different character from the space bar. Searches and comparisons may not match it.

**Some entities remain.** The text was escaped more than once.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

Decoding is done locally. The text is not sent to our servers.
