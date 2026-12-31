---
headings:
  definition: What flattening does
  steps: How to flatten a PDF
  examples: What stays and what gets fixed
  options: Form fields and comments
showExampleSizes: false
definition: |-
  A filled form is two things on top of each other: the printed page and the boxes with your answers. The boxes can be changed by anyone who opens the file, and some programs don't show them at all. Flattening draws them into the page.

  The same works for marked text, stamps and handwritten notes.
steps:
  - Choose the filled PDF.
  - Untick Form fields or Comments if you want to keep one of them as it is.
  - Check in the preview that every answer is there.
  - Select Download, and keep the original in case something has to be corrected.
examples:
  - title: An application form with remarks
    input: |-
      fields=24
      comments=3
    shown: A form with 24 fields and 3 comments, both ticked
  - title: Only the answers are final
    input: |-
      fields=24
      comments=3
      keep=comments
    shown: The same form, only Form fields ticked
    note: Colleagues can still answer the comments.
options:
  - name: Form fields
    description: Text, check boxes, lists and signatures become part of the page. The form can't be filled in any more.
  - name: Comments
    description: Marked text, drawings, stamps and typed remarks are drawn as you see them. The text inside a closed note isn't shown on the page, so it's lost.
errorReference:
  - code: PDF_NOTHING_CHOSEN
    description: Neither form fields nor comments are ticked.
faq:
  - question: Can a flattened PDF be made editable again?
    answer: No. That's the point of it, so keep the file with the fields.
  - question: Is this safer than sending the form as it is?
    answer: It prevents changes by accident. A person with a PDF editor can still change a page. Add a digital signature if changes have to be noticed.
  - question: Does it make the file smaller?
    answer: A little, because the description of the fields goes away. Use Compress PDF if size is the problem.
relatedGuideIds: [signature-on-pdf]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## When it helps

- An upload form rejects your PDF because it "contains form fields".
- The answers show on your computer, but not on a phone or in an email preview.
- A printer leaves out the fields or the stamps.
- You merge several filled forms and want no mix-up between fields with the same name.

## Flatten PDF troubleshooting

**An answer is missing.** The program that filled the form saved the text without its look, and it has letters that the standard font lacks. Open the form in the program again and choose "Print to PDF".

**An empty box looks the same as before.** Nothing was typed there, so only its frame is drawn.

**A form from a public office shows only "Please wait".** It's an XFA form, an old kind that works only in Adobe Reader. Print it to PDF there.

## Limits and privacy<span id="limits-and-resource-protection"></span>

You can flatten up to `20` files of `100 MB` each. Everything is done on your device, and nothing is sent to our servers. Text that was typed into a field is part of the visible page from then on. It can be searched and copied like the rest.
