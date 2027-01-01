---
title: 'Is a signature picture on a PDF enough?'
description: We took a drawn signature back out of a PDF with one command, and added text to a digitally signed file. What each kind of signature proves.
topic: pdf
datePublished: 2026-12-25
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
relatedToolIds:
  - sign-pdf
  - protect-pdf
  - flatten-pdf
---

For a delivery note, a permission slip or most everyday agreements, a picture of your signature is what people expect. It shows that you meant to sign. It does not prove that you did, and it does not show whether the document was changed later. A digital signature with a certificate can do both.

## A picture can be taken out again

We signed a PDF with our [Sign PDF](/sign-pdf) tool by drawing a line on the screen. Then we ran `pdfimages`, a free program that saves the pictures inside a PDF:

```sh
pdfimages -png signed.pdf picture
```

It wrote two files, the drawn line and its transparency. Together they are the signature, ready to be placed on another document. This is not a weakness of one tool. A signature stamped by any program is a picture on the page, just as a scanned one is.

So send a signed file only to people who need it, and don't publish one.

## What a digital signature adds

A digital signature is calculated from the bytes of the file and a private key that only the signer has. We made a test certificate, signed a one-line agreement with the free library pyHanko and checked it with `pdfsig`:

| What we did to the signed file | What `pdfsig` said |
| --- | --- |
| Nothing | Signature is valid, total document signed |
| Changed one byte | Digest mismatch |
| Added "and 900 EUR more." to the page | Signature is valid |

The last row deserves attention. A PDF allows additions at the end of the file, and the signed bytes stay as they were. So the signature is still valid for them. The only difference in the report was that the line "Total document signed" was gone.

**When you check a signed file, don't stop at "valid".** Make sure that the signature covers the whole document. PDF readers that show signatures usually say whether the file was changed after signing, and can show the signed version.

`pdfsig` also said "Certificate issuer is unknown", because we made the certificate ourselves. A signature proves a name only if someone you trust has confirmed who holds the key.

## Is it legally valid?

That depends on the country and the kind of document, so this is no legal advice.

- **European Union.** A signature can't be refused only because it is electronic. Only a qualified electronic signature, made with a certificate from an approved provider, has the same effect as a handwritten one.
- **United States.** Federal law says that a signature may not be denied legal effect only because it is in electronic form. It has exceptions, such as wills.

Some documents need paper, a notary or a qualified signature. Ask the person who will receive it before you send it.

## Which to use

| Situation | Usually enough |
| --- | --- |
| A form, a delivery note, an internal approval | A signature picture |
| A contract where a dispute is possible | A signing service that records who signed and when |
| A law asks for written form | A qualified signature or paper |

Sign with the digital certificate last. Any tool that rewrites the file afterwards, to compress it, merge it or add page numbers, can break the signature. We rewrote our signed file with `qpdf`, and `pdfsig` could no longer read who had signed it.

## References

- [Adobe: electronic signature rules in the European Union](https://helpx.adobe.com/legal/esignatures/regulations/european-union.html)
- [US Code, title 15, section 7001](https://uscode.house.gov/us/usc/t15/s7001/)
- [US Code, title 15, section 7003: exceptions](https://uscode.house.gov/us/usc/t15/s7003/)
- [pyHanko](https://pypi.org/project/pyHanko/)
