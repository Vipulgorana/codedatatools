---
headings:
  definition: 'See the drawing and what is in the file'
  steps: How to view an SVG file
  examples: SVG code and what the viewer finds
showExampleSizes: false
definition: |-
  Open an .svg file or paste its code to see the drawing. SVG Viewer also reads the size, the viewBox and the elements of the file, and points out what may go wrong when you use it.

  The drawing is shown as a picture. Scripts in the file do not run and files it refers to are not loaded, so you can look at an SVG from an unknown source before you use it.
steps:
  - Paste code into SVG code, drop an .svg file there, or select Sample. The drawing appears by itself.
  - Select Larger, Smaller or Fit to change the zoom. Scroll inside the panel to reach the edges.
  - Set Background to White or Black to find shapes that disappear on a light or dark page.
  - Read the warnings. Each one links to its place in the code.
examples:
  - title: Bar chart with a viewBox
    input: |
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100">
        <title>Visits per quarter</title>
        <g fill="#0f766e">
          <rect x="16" y="52" width="24" height="32" rx="2"/>
          <rect x="52" y="36" width="24" height="48" rx="2"/>
          <rect x="88" y="44" width="24" height="40" rx="2"/>
          <rect x="124" y="16" width="24" height="68" rx="2"/>
        </g>
        <path d="M8 84h144" stroke="#6b7280" stroke-width="2"/>
      </svg>
    note: 'The file sets no width or height, so its size comes from the viewBox: 160 × 100 pixels. It scales to any size without losing detail.'
  - title: Icon copied from a web page
    input: |
      <svg width="24" height="24" fill="none" stroke="#1d4ed8" stroke-width="2">
        <circle cx="11" cy="11" r="7"/>
        <path d="M16 16l5 5" stroke-linecap="round"/>
      </svg>
    note: 'Inside HTML this works as it is. A separate .svg file needs the xmlns attribute, so the viewer adds it to the code that you copy or download. It also warns that there is no viewBox.'
errorReference:
  - code: SVG_EMPTY_INPUT
    description: 'There is no code, only spaces and line breaks.'
  - code: SVG_NOT_FOUND
    description: 'The first element is not an svg element. This happens with HTML around the code, or with a different file type.'
  - code: SVG_WRONG_NAMESPACE
    description: 'The svg element names a namespace that is not the one of SVG.'
  - code: SVG_NAMESPACE_ADDED
    description: 'Warning. The attribute xmlns or xmlns:xlink was missing and has been added to the output.'
  - code: SVG_NO_SIZE
    description: 'Warning. The file has no viewBox and no complete width and height. Missing values use the browser default of 300 × 150 pixels.'
  - code: SVG_NO_VIEWBOX
    description: 'Warning. Without a viewBox the drawing does not scale.'
  - code: SVG_INVALID_VIEWBOX
    description: 'Warning. The viewBox is not four numbers, or its width or height is not above zero.'
  - code: SVG_NOTHING_DRAWN
    description: 'Warning. All shapes are definitions, as in an icon sprite.'
  - code: SVG_TOO_COMPLEX_TO_DRAW
    description: 'Warning. The file would draw more than 200,000 elements, so it is not shown.'
  - code: SVG_SCRIPT
    description: 'Warning. The file has a script element, an event attribute such as onload, or a javascript: address.'
  - code: SVG_EXTERNAL_FILE
    description: 'Warning. An image, font, stylesheet or other part is in a separate file.'
  - code: SVG_FOREIGN_OBJECT
    description: 'Warning. The file contains HTML.'
  - code: XML_INVALID_DECLARATION
    description: 'The <?xml …?> line is damaged or not at the very start.'
  - code: XML_INVALID_COMMENT
    description: 'A comment is not closed, or contains two hyphens in a row.'
  - code: XML_INVALID_PI
    description: 'A <?…?> instruction has a wrong name or no end.'
  - code: XML_UNCLOSED_CDATA
    description: 'A CDATA section, often around CSS, has no ]]> at its end.'
  - code: XML_INVALID_CDATA_END
    description: 'The characters ]]> appear in normal text.'
  - code: XML_INVALID_NAME
    description: 'An element or attribute name has a character that is not allowed.'
  - code: XML_INVALID_ATTRIBUTE
    description: 'An attribute has no quotes, no value, or no space before it. JSX such as fill={color} also causes this.'
  - code: XML_DUPLICATE_ATTRIBUTE
    description: 'One element has the same attribute twice.'
  - code: XML_UNBOUND_NAMESPACE
    description: 'A prefix such as inkscape: is used but never declared.'
  - code: XML_UNKNOWN_ENTITY
    description: 'A name such as &nbsp; exists in HTML but not in SVG. Use &#160; instead.'
  - code: XML_INVALID_ENTITY_REF
    description: 'A & is not followed by a valid reference. Write &amp; for the character itself.'
  - code: XML_INVALID_CHARACTER
    description: 'The code contains a control character that XML does not allow.'
  - code: XML_TAG_MISMATCH
    description: 'A closing tag does not match the element that is open.'
  - code: XML_UNCLOSED_TAG
    description: 'The code ends while an element is still open.'
  - code: XML_MULTIPLE_ROOTS
    description: 'There is a second element after </svg>. View one drawing at a time.'
  - code: XML_UNEXPECTED_CONTENT
    description: 'There is text before <svg or after </svg>.'
  - code: XML_UNEXPECTED_EOF
    description: 'The code stops in the middle of a tag.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character pair, usually after a wrong cut.'
  - code: INPUT_TOO_LARGE
    description: 'The file is larger than 5 MiB.'
  - code: INPUT_TOO_DEEP
    description: 'Elements are nested more than 2,500 levels deep.'
  - code: INPUT_TOO_COMPLEX
    description: 'The file has more than 500,000 nodes, or its entities expand to more than 1 MiB of text.'
faq:
  - question: Why is my SVG blank?
    answer: 'Common causes are white shapes on a white background, a viewBox that points away from the shapes, and sprite files whose shapes are all inside symbol elements. Change the background first, then read the warnings.'
  - question: Can an SVG file contain a virus?
    answer: 'It can contain scripts, which run when you open the file directly in a browser. Here it is drawn as a picture, and pictures cannot run scripts. The warning tells you where a script is, but no warning is not proof that a file is harmless.'
  - question: What is the difference between width, height and viewBox?
    answer: 'The width and height say how large the picture is on the page. The viewBox says which part of the drawing fills that space. With a viewBox the same file works as a small icon and as a poster.'
  - question: Why does the text look different here?
    answer: 'The font is probably in a separate file or not installed on your device, so the browser uses another one. Converting text to paths in a drawing program makes it look the same everywhere.'
relatedGuideIds: [svg-not-showing]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
---

## Which problems it reports

| In the file | Effect |
| --- | --- |
| No `viewBox` | CSS crops the drawing instead of scaling it |
| No `xmlns` | Works inside HTML, but not as a file or in an `<img>` |
| `<script>`, `onload` and similar | Ignored in an `<img>`, active when opened directly or placed inline |
| Images, fonts or CSS in other files | Missing in an `<img>` |
| `<foreignObject>` | Shown by browsers, skipped by many drawing programs |

If a program or website does not accept SVG, make an image with [SVG to PNG](/svg-to-png). To use a small drawing in CSS or HTML without a separate file, turn it into a data URI with [Image to Base64](/image-to-base64). To indent code that is on one line, use the [XML Formatter](/xml-formatter).

## Diagrams from text

If the SVG you want is a flowchart or a sequence diagram, the [Mermaid Editor](/mermaid-editor) makes one from a few lines of text.

## SVG troubleshooting

**The first element is not `<svg>`.** You copied a surrounding tag such as `<button>` or `<div>`. Copy only from `<svg` to `</svg>`.

**The code comes from React.** Names such as `strokeWidth` and values in braces are JSX, not SVG. Copy the element from the browser's developer tools instead. There it has its final attributes.

**A picture inside the drawing is missing.** It is linked, not embedded. Export the file again with embedded images.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Updates as you type | `512 KiB` |

Larger files appear after you select **Show SVG**. A DOCTYPE is not used, except for simple text entities, which some older Illustrator files need. Zoom stops when the longer side reaches 8,000 pixels.

The file is read and drawn on your device. It is not saved or sent to our servers.
