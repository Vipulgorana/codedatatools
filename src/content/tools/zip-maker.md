---
headings:
  definition: One file instead of many
  steps: How to make a ZIP file
  examples: What the ZIP contains
  options: Name and files
showExampleSizes: false
definition: |-
  Some forms take a single attachment, and twenty photos are easier to send as one file. Choose the files here and download them as a ZIP, which Windows, macOS, Android and iPhone can open without extra software.
  
  The ZIP is built on your device, so a slow connection doesn't matter.
steps:
  - Choose or drop the files.
  - Type a name for the ZIP, or keep files.zip.
  - Press Download ZIP.
examples:
  - title: Documents for one application
    input: |-
      name=application
      files=cv.pdf, degree.pdf, photo.jpg
    shown: Three files, name application
  - title: Two files with the same name
    input: |-
      name=scans
      files=scan.jpg, scan.jpg
    shown: scan.jpg chosen twice
    note: The second one gets a number, so neither is lost on unpacking.
  - title: A name with characters that file systems refuse
    input: |-
      name=report 3/4
      files=report.docx
    shown: One file, name report 3/4
options:
  - name: Name of the ZIP file
    description: The .zip ending is added. Characters that systems refuse become hyphens.
  - name: Files
    description: Any kind. Each is compressed when that makes it smaller, and stored as it is otherwise.
errorReference:
  - code: ZIP_NO_FILES
    description: There is no file in the list.
  - code: ZIP_TOO_LARGE
    description: The files together are larger than the page accepts.
faq:
  - question: Can I put a password on the ZIP?
    answer: No. For a confidential PDF, protect the PDF itself before you pack it.
  - question: Why is the ZIP hardly smaller?
    answer: Photos, videos and most PDF files are compressed already. Packing them changes little.
  - question: Can I add a whole folder?
    answer: Choose the files inside it. The page puts them side by side, without folders.
relatedGuideIds: [compress-video-for-email, zip-not-smaller]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## Making files smaller first

A ZIP helps with text, spreadsheets exported as CSV, and old document formats. For pictures, shrink them with the [Image Compressor](/image-compressor) before packing, and for a large document try [Compress PDF](/compress-pdf).

## ZIP troubleshooting

**The download does not start on an iPhone.** Look in the Files app under Downloads. Tap the ZIP there to unpack it.

**The ZIP could not be made.** A chosen file was moved, renamed or is still syncing from a cloud drive. Choose it again.

**The page slows down with large files.** The files are held in memory while they are packed. Close other tabs, or split them over two ZIP files.

## Limits and privacy<span id="limits-and-resource-protection"></span>

At most `500` files and `200 MB` together. They are read and packed by your browser and are not sent to our servers.
