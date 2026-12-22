---
definition: Paste HTML or open an .html file to see how the page looks. HTML Viewer shows markup, inline CSS and embedded images in a locked frame inside your browser. JavaScript does not run and remote files are not loaded, so you can look at an unfamiliar file without contacting the servers it links to.
steps:
  - Paste a page or a fragment into Input HTML, upload an .html file, or click Sample.
  - Click Preview HTML or press Ctrl/⌘+Enter.
  - Select Phone width to see the page at up to 390 pixels wide.
  - Edit the HTML and preview it again. An older preview is marked Out of date.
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
    note: The style block works. The media query makes the margin smaller when you select Phone width. The output is the document given to the frame, which is your HTML after one added policy line. Link, frame and anchor tags are changed so that they cannot connect to other sites.
  - title: Fragment with a script and a remote image
    input: |
      <p style="color: #b91c1c">This text is red.</p>
      <script>document.body.textContent = 'Changed by a script';</script>
      <img src="https://example.com/pixel.png" alt="Remote image">
    note: The red text appears. The script does not run and the image is not requested, so its alt text is shown.
options:
  - name: Phone width
    description: Off by default. Limits the preview to 390 pixels, so media queries for narrow screens apply.
  - name: Wrap
    description: On by default. Wraps long lines in the input editor and does not affect the preview.
errorReference:
  - code: HTML_EMPTY_INPUT
    description: 'The input is empty or has only spaces and line breaks.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 2 MiB.'
faq:
  - question: Why does my page look unstyled?
    answer: Its CSS is probably in a separate file, and the viewer does not load files. Copy the CSS into a <style> element in the page and preview it again.
  - question: Why are images missing?
    answer: Images with a web address or a file path are blocked. An image embedded as a data URL is shown, which you can make with Base64 Encoder.
  - question: Can it run JavaScript?
    answer: No, and there is no option for it. Pages built by JavaScript, such as most React or Vue applications, will look empty here. Open those in a local development server.
  - question: Is it safe to preview HTML from someone else?
    answer: The page cannot run scripts, submit forms or load remote files here. It can still show misleading text, so do not trust what it says or type real passwords into it.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Checking an HTML email or template before you send it.
- Looking at a saved page or an exported report without running its scripts.
- Trying a small HTML and CSS change next to its result.

## What the preview shows

| Part of the page | In the preview |
| --- | --- |
| HTML elements, `style` attributes and `<style>` blocks | Shown |
| Inline SVG and images or fonts in `data:` URLs | Shown |
| Images, stylesheets, fonts and video with a URL | Blocked |
| `<script>`, `onclick` and other event attributes | Blocked |
| Form submission, pop-ups, downloads and embedded frames | Blocked |
| Links, including links within the page | Do nothing |

## Common errors and troubleshooting

- **The preview is blank:** The page may create its content with JavaScript, or its text may be hidden until a script runs.
- **Email layout differs from the real message:** Email programs support different CSS. This preview uses the rules of your own browser.
- **The preview is out of date:** It changes only when you click Preview HTML.

## Limits and resource protection

- Input is capped at `2 MiB`. The page is drawn by your browser, so a very large or complex page can be slow.
- Your HTML is held in browser memory. It is not saved or added to the page address.
- Clear removes both the input and the preview.
