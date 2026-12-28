---
headings:
  definition: What a PDF says about you
  steps: How to view and change the details
  examples: Details as the file stores them
  options: Fields you can write and fields that programs add
showExampleSizes: false
definition: |-
  Open the properties of a CV, and the author may be the person whose template it was. An offer can carry the name of last year's customer as its title, and that title appears in the browser tab.

  This page shows these details, lets you correct them, and removes the ones that nobody needs to see.
steps:
  - Choose a PDF. Its details appear in the fields.
  - Correct Title, Author, Subject and Keywords, or empty them.
  - Leave Remove what programs added ticked if you don't want to send dates and program names.
  - Select Download PDF.
examples:
  - title: What a word processor wrote
    input: |-
      Title=Microsoft Word - offer_v7_FINAL.docx
      Author=Jana Novak
      Creator=PScript5.dll Version 5.2.2
      CreationDate=D:20260314093000+01'00'
    shown: Four entries inside a PDF
    note: Dates are stored in a short form with the time zone, which hints at where you were.
options:
  - name: Title
    description: Shown in the tab of the browser and in search results instead of the file name.
  - name: Author, Subject and Keywords
    description: Free text. Separate keywords with commas.
  - name: Remove what programs added
    description: Takes out the names of programs, both dates and entries that some programs invent, such as Company.
errorReference:
  - code: PDF_BAD_DATE
    description: A date in the file is not written as the PDF format wants it.
faq:
  - question: Does the PDF contain my name anywhere else?
    answer: Perhaps. Comments often carry the name of the person who wrote them, photos can have GPS data, and the text itself may name you. This page changes only the details of the document.
  - question: Can I set the creation date?
    answer: No, you can only keep or remove it.
  - question: Is the change visible to others?
    answer: They see the new details and nothing that says they were changed. The old ones aren't in the new file.
relatedGuideIds: [redact-pdf]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Before you send a document

1. Remove the details here.
2. Fix comments and form fields with [Flatten PDF](/flatten-pdf), so that the names of their authors go too.
3. Look at the file name. `offer_v7_FINAL_jana.pdf` tells its own story.

A black box that you drew over a text in an office program doesn't remove the text. To take it out for good, use [Redact PDF](/redact-pdf).

## PDF metadata troubleshooting

**My reader still shows the old title.** Close the file and open the new one. The name ends with `-details`.

**The browser tab shows the file name.** The title is empty. Type one and save again.

**XMP is always removed, why?** It's a second copy of the same details. Readers prefer it, so an old copy would hide your changes. A PDF/A archive file needs it, and is an ordinary PDF afterwards.

## Limits and privacy<span id="limits-and-resource-protection"></span>

One file at a time, up to `100 MB`. The details are read and written on your device. Neither the file nor what you type is sent to our servers.
