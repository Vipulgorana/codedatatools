---
title: 'Why a ZIP file is hardly smaller'
description: 'We zipped a photo, a video, a song, an Excel file and a CSV. Only some of them shrank. What to do with the files that a ZIP cannot make smaller.'
topic: files
datePublished: 2026-12-28
dateModified: 2026-12-28
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-28
relatedToolIds: [zip-maker, image-compressor, compress-pdf, compress-video, csv-splitter]
---

Photos, videos, music, Excel files and most PDFs are compressed when they are saved. A ZIP file looks for repetition, and in these files there is hardly any left. Plain text, CSV and JSON shrink a lot.

To pack several files into one, use the [ZIP File Maker](/zip-maker). To get below a size limit, make the files themselves smaller first.

## Nine files, zipped one by one

We put each of these files into its own ZIP:

| File | Before | In the ZIP | Saved |
| --- | --- | --- | --- |
| Photo, JPEG | 70.7 KB | 70.8 KB | Nothing |
| The same photo, PNG | 466.7 KB | 466.8 KB | Nothing |
| Video, MP4 | 1,055.7 KB | 1,054.4 KB | 0.1% |
| Song, MP3 | 129.2 KB | 127.9 KB | 1% |
| PDF with three photos | 73.3 KB | 72.1 KB | 2% |
| Excel file, 40,000 rows | 1,640 KB | 1,572 KB | 4% |
| Sound, WAV | 2,811 KB | 1,699 KB | 40% |
| The Excel rows as CSV | 1,900 KB | 570 KB | 70% |
| 20,000 of the rows as JSON | 3,430 KB | 378 KB | 89% |

The two pictures even grew by 118 bytes. A ZIP keeps a list with the name, date and size of each file, and that list needs room as well.

## Why text shrinks and photos don't

ZIP writes a passage once and then points back to it. Our JSON file repeats `"customer":` 20,000 times, so nearly all of that disappears. After that, frequent letters get short codes and rare ones long codes.

A JPEG has been through the same kind of coding when the camera saved it. What remains looks like noise, and noise has no passages to point back to. An `.xlsx` or `.docx` file goes one step further: it is a ZIP file under another name. Rename a copy to `.zip` and you can open it.

It also means that zipping twice gains nothing, and neither does another program with the setting "maximum". The next few percent don't get a video through a 20 MB limit.

## What to do instead

| You have | Do this first |
| --- | --- |
| Photos | Make them smaller with the [Image Compressor](/image-compressor). A phone photo often loses most of its size without a visible change |
| A video | Trim it, then [compress it to a size](/compress-video). See [how to send a video by email](/guides/compress-video-for-email) |
| A PDF with scans | Use [Compress PDF](/compress-pdf), which reduces the pictures inside |
| Word or PowerPoint with photos | Shrink the photos before you insert them |
| CSV, JSON or log files | Zip them. That is all they need |

A CSV that is too large even as a ZIP can be cut into parts with the [CSV Splitter](/csv-splitter), which hands you the parts in one ZIP.

## When a ZIP is right anyway

- **Many files, one attachment.** Forty photos arrive as one file, with their names.
- **A form that takes a single file.** Check that it accepts `.zip`, because many want a PDF.
- **To notice damage.** A ZIP stores a check number for each file. If the transfer went wrong, unpacking reports an error instead of giving you a broken file.

A ZIP hides nothing. Whoever gets it can open it, unless it was made with a password.

## References

- [PKWARE: .ZIP File Format Specification](https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT)
- [RFC 1951: DEFLATE Compressed Data Format](https://www.rfc-editor.org/rfc/rfc1951)
- [Microsoft: Structure of an Excel (.xlsx) file](https://learn.microsoft.com/en-us/office/open-xml/spreadsheet/structure-of-a-spreadsheetml-document)
