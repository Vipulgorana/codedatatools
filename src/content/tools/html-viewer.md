---
headings:
  definition: What can you check with an HTML viewer?
  steps: How to preview HTML
  examples: Pages and what the preview shows
  options: Preview options
showExampleSizes: false
definition: |-
  HTML Viewer draws a page or a fragment next to its source. It is a safe way to look at an email template, a saved report or a file that someone sent you.

  The page is shown in a locked frame. Scripts do not run and nothing is fetched from other servers, so what you see is the HTML and the CSS inside the file itself.
steps:
  - Paste HTML into Input HTML, or upload an .html file.
  - Select Preview HTML, or press Ctrl+Enter (⌘+Enter on a Mac).
  - Choose Tablet width or Phone width to see how the page adapts, or Large view for more room.
  - Change the source and select Preview HTML again to update the frame.
examples:
  - title: Page with its own styles
    input: |
      <!doctype html>
      <html lang="en">
        <head>
          <title>Order received</title>
          <style>
            body { font-family: sans-serif; margin: 2rem; color: #1f2937; }
            .card { border: 1px solid #6b7280; border-radius: 8px; padding: 1rem; }
            @media (max-width: 480px) { body { margin: 0.5rem; } }
          </style>
        </head>
        <body>
          <main class="card">
            <h1>Order received</h1>
            <p>We will email you when it ships.</p>
          </main>
        </body>
      </html>
    note: 'The style block applies, and Phone width triggers the media query. The second panel shows the document that the frame receives: your HTML with one policy line added.'
  - title: Fragment with a script and a remote image
    input: |
      <p style="color: #b91c1c">This text is red.</p>
      <script>document.body.textContent = 'Changed by a script';</script>
      <img src="https://example.com/pixel.png" alt="Remote image">
    note: 'You see the red text and the alt text of the image. The script does not run and the image address is never requested.'
options:
  - name: Tablet width and Phone width
    description: Off by default. They set the frame to 768 or 390 pixels, so that media queries for those sizes apply. Select the button again for the full width.
  - name: Large view
    description: Opens the preview over almost the whole window. Close brings you back to the source.
  - name: Wrap
    description: On by default. Wraps long lines in the editor and does not affect the preview.
errorReference:
  - code: HTML_EMPTY_INPUT
    description: 'The input is empty or has only spaces and line breaks.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 2 MiB.'
faq:
  - question: Why does my page look unstyled?
    answer: 'Its CSS is probably in a separate file, which is not loaded. Put the rules in a style element and preview again.'
  - question: Why are pictures missing?
    answer: 'Images with a web address or a file path are blocked. An image written as a data URL is shown, and Image to Base64 can make one.'
  - question: Why is the page empty?
    answer: 'Pages that build their content with JavaScript, such as many single-page applications, have nothing to show here. Use a local development server for those.'
  - question: Is a preview proof that a file is harmless?
    answer: 'No. The frame stops it from acting here, but the text may still try to mislead you, and the same file can run scripts when opened elsewhere.'
relatedGuideIds: [escape-html, html-whitespace]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## What the preview shows

| Part of the page | In the preview |
| --- | --- |
| Elements, `style` attributes and `style` blocks | Shown |
| Inline SVG and `data:` images and fonts | Shown |
| Images, stylesheets and fonts with a URL | Blocked |
| Scripts and event attributes such as `onclick` | Blocked |
| Forms, pop-ups, downloads and embedded frames | Blocked |
| Links | Do nothing |

To see a picture from your computer in its place, turn the file into a `data:` address with [Image to Base64](/image-to-base64) and use that as the `src`.

Email programs support less CSS than browsers, so test an email in real mail clients too. To indent the source first, use the [HTML Formatter](/html-formatter).

## Preview troubleshooting

**The mobile layout shows on a computer.** The frame beside the source is narrower than your screen, so rules for small screens apply. Select **Large view**, or **Tablet width** and scroll sideways.

**The frame did not change.** The preview updates only when you select **Preview HTML**. Until then it is marked **Out of date**.

**Fonts look different.** A web font loaded by URL is blocked, so your system font is used.

**A link does not open.** That is intended. Copy the address from the source if you trust it.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `2 MiB` |

The frame is drawn by your own browser. Your HTML is not saved, added to the address bar or sent to our servers, and **Clear** removes both the source and the preview.
