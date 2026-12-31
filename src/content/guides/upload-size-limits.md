---
title: 'Photo, signature or PDF size limits in forms'
description: 'A form wants a 20 to 50 KB photo and a signature above 10 KB. We resized both as asked, and both came out too small. Settings that work, with our file sizes.'
topic: files
datePublished: 2026-12-25
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
relatedToolIds:
  - image-resizer
  - image-compressor
  - compress-pdf
  - signature-maker
  - passport-photo-maker
  - heic-to-jpg
  - data-size-converter
  - crop-image
---

Look for three rules on the form: the shape in pixels, the largest size in KB and the smallest size in KB. Crop and resize the picture first, and set the KB limit last. The smallest size is the rule that people miss, because a picture can be too small as well.

## What forms ask for

These are three real forms from India. Yours may differ, so read its own page.

| Form | What it asks for |
| --- | --- |
| Apprentice application, Punjab & Sind Bank | Photo: JPG, 200 × 230 pixels preferred, 20 to 50 KB. Signature: JPG, 140 × 60 pixels preferred, 10 to 20 KB |
| Indian e-visa, supporting documents | PDF, 10 to 500 KB |
| Passport application at the embassy in Bogotá | Photo: 630 × 810 pixels. All documents together: PDF, at most 1 MB |

Other bank and job forms in India use the numbers of the first row too.

## The preferred pixels can make the file too small

We made two test pictures: a portrait enlarged to the size of a phone photo, 2.9 MB, and a drawn signature with the grain of a photo, 753 KB. Then we resized both with the [Image Resizer](/image-resizer) and saved them as JPEG:

| Picture | Pixels | File size | Allowed |
| --- | --- | --- | --- |
| Portrait | 200 × 230 | 14 KB | No, below 20 KB |
| Portrait | 400 × 460 | 40 KB | Yes |
| Signature | 140 × 60 | 2 KB | No, below 10 KB |
| Signature | 280 × 120 | 5 KB | No |
| Signature | 560 × 240 | 14 KB | Yes |

A signature is a few dark lines on plain paper, and JPEG stores plain areas in almost no space. Even at the highest quality that JPEG has, ours reached only 7 KB at 140 × 60 pixels.

So keep the shape and use more pixels: twice the width and height for the photo, four times for the signature. "Preferred" suggests that the pixels are a recommendation, while the KB range is a limit. If the form insists on the exact pixels too, ask its help desk before you pay a fee.

## The photo

1. Open the [Image Resizer](/image-resizer). Enter 400 and 460, choose Fill and crop, and save as JPEG.
2. Look at the result. Fill and crop keeps the middle, so if the head is cut off, use [Crop Image](/crop-image) first.
3. Select Open in another tool, then Image Compressor. Type 50 under Make it smaller than and 20 under Not smaller than. If the file is already between the two, it stays as it is.

Our portrait at 630 × 810 pixels had 88 KB. With a limit of 50 it came out at 49 KB and kept all its pixels.

## The signature

1. Sign on white paper with a black pen and take a photo from straight above, without a shadow.
2. Crop it close to the signature, in the shape that the form wants. 140 × 60 is a little more than twice as wide as high.
3. Resize it to 560 × 240 pixels as JPEG and check that it has between 10 and 20 KB.

If it doesn't, open it in the Image Compressor as for the photo, with 20 under Make it smaller than and 10 under Not smaller than. A file that is too small then gets more pixels until it fits. A signature drawn on the screen with the [Signature Maker](/signature-maker) has no background and is saved as PNG, so convert it to JPEG. Check first that a drawn one is allowed. The bank above asks for black ink on white paper.

## The PDF

We made a PDF of three pages of text that look like a color scan at 200 dpi, 2.9 MB in all. Then we gave [Compress PDF](/compress-pdf) three limits:

| Limit in KB | Result |
| --- | --- |
| 500 | 420 KB |
| 200 | 152 KB |
| 100 | 101 KB, and the page says that it can't get any smaller |

Read the small print in the compressed file before you upload it. If it has suffered, upload fewer pages, or scan again in gray. More on this in [why a PDF is so large](/guides/pdf-file-size).

## If the form still refuses the file

- **"File too large", though it fits.** Some programs count 1,024 bytes as a KB and others 1,000. Our tools use 1,000, so a file at our limit fits both. For the smallest size it is the other way round. Not smaller than in the Image Compressor allows for that. Elsewhere, aim for 21 KB when the form says 20.
- **"Invalid format".** The form may want `.jpg` and get a PNG, a HEIC or a WebP file. Convert it with the [Image Converter](/image-converter), or with [HEIC to JPG](/heic-to-jpg) if it came from an iPhone. Changing the ending of the name is not enough.
- **A rule about DPI.** For an upload only the pixels count. If the form checks the number anyway, [Change Image DPI](/change-image-dpi) sets it without touching the picture.
- **The name of the file.** Try letters and numbers only, without spaces.

## References

- [Punjab & Sind Bank: how to scan and upload documents (PDF)](https://punjabandsind.bank.in/system/uploads/document/2150_2024101518104187881.pdf)
- [Indian e-visa: document upload](https://indianvisaonline.gov.in/visa/DocumentUpload)
- [Embassy of India, Bogotá: photograph, signature and documents (PDF)](https://www.eoibogota.gov.in/content/Guidelines-for-uploading-of-ICAO-photograph-signature-and-Documents-which-are-mandatory-at-applicants-level_1.pdf)
