---
headings:
  definition: Removed and not only covered
  steps: How to black out text in a PDF
  examples: What the search finds
  options: Boxes and search
showExampleSizes: false
definition: |-
  A black rectangle from an office program lies on top of the text. Select the line, copy it, and the name is back. Court files and reports have leaked that way more than once.

  Here every page with a box is turned into an image, and the image has nothing but black under the box. Letters, links and form fields of that page are left out of the new file.
steps:
  - Choose the PDF.
  - Draw boxes with the mouse, or use Add box on a phone or with the keyboard.
  - To cover a name everywhere, type it next to Cover every.
  - Go through all pages and check the boxes.
  - Select Download PDF, then try to copy the covered text from the new file.
examples:
  - title: A name in a letter
    input: |-
      find=Jana Novak
      Dear Jana Novak,
      we have received your letter.
      Copy to: JANA  NOVAK, Harbour Street 4
    shown: Jana Novak in a text of three lines
    note: Capital letters and extra spaces make no difference.
options:
  - name: Draw a box
    description: Press the mouse button at one corner and let go at the other. Boxes can be moved and resized until you download.
  - name: Add box and Remove box
    description: Work without a mouse. The Delete key removes the selected box too.
  - name: Cover every
    description: Finds a word or number in the text of all pages and puts a box over each place.
errorReference:
  - code: PDF_NOTHING_MARKED
    description: There is no box on any page, or the search found nothing.
faq:
  - question: Can the black boxes be removed?
    answer: No. There's nothing under them. The page is a picture whose pixels are black at that place.
  - question: Can the text on a redacted page still be searched?
    answer: Not on pages with a box, since they're images now. All other pages keep their text.
  - question: Why are bookmarks and attachments gone?
    answer: They can repeat what you've covered, for example a name in a bookmark. The title, author and the text for screen readers are removed for the same reason.
  - question: Does the search find names in a scan?
    answer: No, a scan has no text. Draw the boxes by hand.
relatedGuideIds: [redact-pdf]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## What people forget

- The same name on another page, in a header, or in a file name.
- Initials, a signature or a photo that shows who it is.
- An account number of which the last digits are visible.
- The length of a box. If only two names are possible, a short one gives itself away. Make all boxes equally wide.

## Redact PDF troubleshooting

**The search misses a word that I can see.** It may be part of an image, or the PDF splits it over two lines. Cover it by hand.

**A box is a little too wide.** The position inside a line is estimated from the letters, and some room is added on purpose. Drag the edge if it hides too much.

**The file is much larger now.** Images need more space than text. Try [Compress PDF](/compress-pdf) afterwards.

## Limits and privacy<span id="limits-and-resource-protection"></span>

One PDF at a time, up to `100 MB`. Redacted pages are saved with 200 dpi. The file and the words you search for stay on your device and are not sent to our servers. Your own copy isn't changed, so don't mix up the two when you send one.
