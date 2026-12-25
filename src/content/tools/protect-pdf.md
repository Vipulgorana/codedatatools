---
headings:
  definition: What the password protects
  steps: How to put a password on a PDF
  examples: What a reader sees
  options: Encryption and permissions
showExampleSizes: false
definition: |-
  The whole content of the file is encrypted with your password. Without it, a program sees only noise, and there is no back door.

  That also applies to you. If you forget the password, nobody can bring the file back, so keep the original or write the password down in a safe place.
steps:
  - Choose the PDF and type a password.
  - Open Allow printing, Allow copying text or Allow changes if you want to limit them.
  - Select Download.
  - Open the new file once and try the password before you send it.
examples:
  - title: A payslip by email
    input: |-
      password=coast-train-1864
    shown: Password coast-train-1864, everything allowed
    note: Send the password another way, for example by phone. In the same email it protects nothing.
  - title: A draft that readers shouldn't print
    input: |-
      password=harbour-draft-7
      forbid=printing copying
    shown: Password harbour-draft-7, printing and copying not allowed
options:
  - name: Password
    description: Any characters, spaces included. With AES-256 it can have up to 127 bytes, with AES-128 up to 32.
  - name: Encryption
    description: AES-256 for every current reader. Choose AES-128 only if somebody has a very old program.
  - name: Allow printing, copying and changes
    description: Notes for the reader of the file. Acrobat and most others follow them, but a program can ignore them.
errorReference:
  - code: PDF_NO_PASSWORD
    description: The password field is empty.
  - code: PDF_PASSWORD_TOO_LONG
    description: The password is longer than the encryption can use. The rest would be cut off without a word.
faq:
  - question: How safe is a PDF password?
    answer: The encryption is strong, so the password is the weak point. Short words and dates can be tried out by a computer in minutes. Use four or five random words, or let the Password Generator make one.
  - question: Can I forbid printing without a password for opening?
    answer: Not here. Such a file opens for everyone, and many programs remove the limit with one click, which gives a false sense of safety.
  - question: Can I change the password later?
    answer: Yes. Add the protected file here, type the old password to open it, and set a new one.
  - question: Can anyone see the title of the PDF without the password?
    answer: Only the file name, the size and the number of pages may be visible. Title, author, text and images are encrypted.
relatedGuideIds: [pdf-password-security, signature-on-pdf]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Choosing a password that you can say on the phone

Four or five words that have nothing to do with each other are easy to read out and hard to guess, such as `maple-orbit-cactus-ferry`. Avoid letters that look alike, for example `l`, `I` and `1`. The [Password Generator](/password-generator) makes random ones.

## Protect PDF troubleshooting

**The recipient's program says that the password is wrong.** Check capital letters and spaces at the end first. If the program is from before 2010, make the file again with AES-128.

**The preview of the attachment is empty in the mail app.** That's normal. Many previews can't ask for a password. Download the file and open it.

**A PDF/A file is no longer PDF/A.** Archive files must open without a password, so a protected one can't follow that standard.

## Limits and privacy<span id="limits-and-resource-protection"></span>

You can protect up to `20` files of `100 MB` with the same password. The files are encrypted on your device. Neither they nor the password are sent to our servers, and the password isn't kept for your next visit.
