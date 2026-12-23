---
headings:
  definition: What needs encoding in a URL?
  steps: How to URL-encode text
  examples: Values before and after encoding
  options: Component or full URL
showExampleSizes: false
definition: |-
  Some characters have a job in a web address: & separates parameters and # starts the fragment. A value that contains one has to be percent-encoded, or the server receives something else.

  URL Encoder offers both of the usual methods: one for a single value and one for a complete address.
steps:
  - Paste the value or address into Input text or URL.
  - Choose Component for one value, or Full URL for a whole address.
  - Turn on the + option under Options if the receiver expects form encoding.
  - Select Encode URL, or press Ctrl+Enter (⌘+Enter on a Mac), and copy the result.
examples:
  - title: A search term with symbols
    input: 'fish & chips=50% off/now'
    note: 'Every character that could split the address is encoded, so the whole text arrives as one value.'
  - title: A return address as a parameter
    input: 'https://example.com/a b?q=x&y=1#top'
    note: 'Use this form after ?next= so that its own ? and & are not read as part of the outer address.'
options:
  - name: Mode
    description: 'Component (default) encodes separators such as / ? & = and #. Full URL keeps them and encodes spaces, non-ASCII text and other unsafe characters.'
  - name: Encode spaces as "+"
    description: For form-style query strings, in Component mode only. A real plus sign is still written as %2B.
errorReference:
  - code: INPUT_INVALID_UNICODE
    description: 'Text contains an unpaired UTF-16 surrogate code unit, which has no valid UTF-8 percent encoding.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 5 MiB limit (bounding 3x worst-case percent-encoding expansion within 20 MiB).'
  - code: OUTPUT_TOO_LARGE
    description: 'Percent-encoded output would exceed the 20 MiB output cap.'
  - code: URL_FORM_SPACE_COMPONENT_ONLY
    description: 'Info: "+" form space encoding applies only in Component mode; Full URL mode encodes spaces as %20.'
faq:
  - question: Which mode should I use?
    answer: 'Component for anything you are inserting into an address. Full URL only for an address that is already put together and just contains spaces or accented letters.'
  - question: Why are ! and * not encoded?
    answer: 'The browser functions behind this tool leave a few marks alone, including ! * ( ) and the apostrophe. Some signing schemes want them encoded, so check the receiver.'
  - question: Is percent-encoding encryption?
    answer: 'No. Anyone can decode it. Do not put passwords or tokens in a URL, which is often written to logs.'
  - question: How are accented letters and emoji written?
    answer: 'As their UTF-8 bytes, so é becomes %C3%A9.'
relatedGuideIds:
  - url-encoding
  - escape-html
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Building a query string

Encode each value separately, then join the pairs yourself:

<pre tabindex="0"><code>?q=fish%20%26%20chips&amp;page=2</code></pre>

Encoding the finished query string in Component mode would turn the `=` and `&` that you need into data.

To check what a server will read, use the [URL Decoder](/url-decoder).

## URL encoding troubleshooting

**`%20` became `%2520`.** The input was already encoded. Start from the plain text.

**A parameter is cut off at `&`.** It was encoded in Full URL mode, which leaves `&` alone.

**Square brackets in an IPv6 host were encoded.** Full URL mode encodes `[` and `]`. Keep the host out of the text you encode.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Result | `20 MiB` |

Encoding happens in your browser. The address is not requested and is not sent to our servers.
