---
headings:
  definition: What you can change here
  steps: How to reorder, rotate or delete pages
  examples: What moving and deleting do
  options: Working with many pages
showExampleSizes: false
definition: |-
  Your scanner put the last page first, two sheets are upside down, and one is blank. Here you see all pages side by side and can put that right in a minute.

  Add a second PDF, and its pages land at the end of the same grid. Move them between the others, and you have mixed two documents.
steps:
  - Choose a PDF and wait for the small pages to appear.
  - Click a page to select it. Hold Shift and click another to select everything between them.
  - Drag the selected pages to a new place, or use Turn left, Turn right, Earlier, Later, Duplicate and Delete.
  - Select Download PDF. Your own file stays as it is.
examples:
  - title: The last page belongs to the front, and page 2 is blank
    input: |-
      pages=5
      move=5 to 1
      delete=2
    shown: 5 pages, page 5 moved to the front, page 2 deleted
  - title: One page lies on its side
    input: |-
      pages=3
      rotate=2 by 90
    shown: 3 pages, page 2 turned right once
    note: The turn is stored in the file, so every reader and printer shows the page upright.
options:
  - name: Select
    description: Type 1-3, 8 in the field to select those pages, or use Select all.
  - name: Earlier and Later
    description: Move the selected pages by one place. They do the same as dragging, and work with a keyboard or on a phone.
  - name: Undo
    description: Takes back up to 50 changes, one at a time.
errorReference:
  - code: PDF_BAD_PAGES
    description: The selection is not a page or a range, or the PDF has fewer pages.
  - code: PDF_NO_PAGES_LEFT
    description: Every page was deleted. A PDF needs at least one.
faq:
  - question: Is a deleted page really gone?
    answer: Yes, from the new file. Its text, images, comments and bookmarks aren't copied. They are still in your original, so be careful which of the two you send.
  - question: Does turning a page reduce the quality?
    answer: No. Only a number that says how to show the page changes. The text and images aren't touched.
  - question: Can I turn every page at once?
    answer: Yes. Choose Select all, then Turn left or Turn right.
  - question: Can I insert an empty page?
    answer: Not yet. As a workaround, add a PDF with one blank page and move that page to its place.
relatedGuideIds: [pdf-file-size, redact-pdf, print-pdf-booklet, pdf-sideways]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Sorting a scan of both sides

Some scanners read all the front sides first and then all the back sides in reverse. For 6 sheets, that gives you 1, 3, 5, 7, 9, 11 and then 12, 10, 8, 6, 4, 2. Select each back side and drag it behind its front side. For a long stack, it's quicker to look for a setting such as "duplex" in the scanner.

## Organize PDF troubleshooting

**Dragging doesn't work on a phone.** Tap the page and use the arrows for Earlier and Later. A finger that moves over the pages scrolls instead.

**A page looks turned in the grid but not in my reader.** Some programs remember their own view. Close the file and open the new one again.

**Pages stay gray for a while.** They're drawn when they come into view. Large scans take a moment each.

**The new PDF lost its signature.** A digital signature is only valid for the unchanged file.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Files can have up to `100 MB`, and one grid holds up to `1,000` pages. Nothing is sent to our servers, and nothing is saved until you download. If you close the tab before that, your changes are lost.
