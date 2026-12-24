---
headings:
  definition: What can be removed
  steps: How to remove the password
  examples: With and without a password
  options: Two kinds of locks
showExampleSizes: false
definition: |-
  A bank statement that asks for your birth date every time is a nuisance on your own computer. Type the password once, and you get a copy that opens right away.

  Some PDFs open without a password but refuse to print or copy. Those limits are removed too.
steps:
  - Choose the PDF.
  - Type its password, if the page asks for one.
  - Check the preview and select Download.
examples:
  - title: You know the password
    input: |-
      open=password
      typed=yes
    shown: A statement that asks for a password, and you typed it
  - title: The PDF opens, but the print button is gray
    input: open=free
    shown: A form that opens without a password but can't be printed
options:
  - name: Password to open the file
    description: The content is encrypted. Only the right password opens it, here as everywhere else.
  - name: Limits on printing, copying and changes
    description: The file opens for everyone and asks programs to refuse some actions. Removing this needs no password.
errorReference:
  - code: PDF_PASSWORD_NEEDED
    description: The file is encrypted and nobody has typed the password yet.
  - code: PDF_PASSWORD_WRONG
    description: The password doesn't open this file. Capital letters count.
  - code: PDF_NOT_A_PDF
    description: The file is something else, whatever its name says.
  - code: PDF_DAMAGED
    description: The file is cut off or its structure is broken.
faq:
  - question: Can you open a PDF if I forgot the password?
    answer: No, and this page doesn't try to guess it. Ask whoever sent you the file, or look for a letter that explains the password. Banks often use a birth date or part of the account number.
  - question: Am I allowed to remove the protection?
    answer: For your own documents, usually yes. If the file belongs to someone else, their terms or the law where you live may forbid it, so ask them first.
  - question: Does the unlocked file look different?
    answer: No. Pages, text, links and form fields are the same. Only a digital signature is no longer valid, because the file has changed.
relatedGuideIds: [pdf-password-security]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Unlock PDF troubleshooting

**The password is right, but the page refuses it.** Type it instead of pasting it, because a space at the end is easy to miss. Statements often want a date without dots, such as `04071985`.

**The note says that there was nothing to remove.** The PDF had no password and no limits. If you still can't type into it, it may be a scan or a form without fields.

**The file needs a certificate or a special reader.** Company systems sometimes lock PDFs to a person or a device. That isn't a password, and it can't be removed here.

## Limits and data handling<span id="limits-and-resource-protection"></span>

Up to `20` files of `100 MB` each can be unlocked in one go. The password is used on your device to open the file. It isn't sent to our servers or stored. The new copy is open to everyone who gets it, so don't forward it by accident.
