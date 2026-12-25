---
title: 'How to print a PDF as a booklet'
description: Page order for 8 and 12 pages, the right double-sided setting, how small the text gets, and what to do when the back is upside down.
topic: pdf
datePublished: 2026-12-25
dateModified: 2026-12-25
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
relatedToolIds: [pdf-pages-per-sheet, add-page-numbers-to-pdf, organize-pdf]
---

A booklet is printed with two pages next to each other on each side of the paper, in an order that looks wrong until you fold it. The setting that matters most is **Flip on short edge**. With the other one, every second side is upside down.

## The order of the pages

Each sheet carries four pages. The first and the last page share a side, because they are the front and back cover.

| Sheet | Side | 8 pages | 12 pages |
| --- | --- | --- | --- |
| 1 | Front | 8, 1 | 12, 1 |
| 1 | Back | 2, 7 | 2, 11 |
| 2 | Front | 6, 3 | 10, 3 |
| 2 | Back | 4, 5 | 4, 9 |
| 3 | Front | | 8, 5 |
| 3 | Back | | 6, 7 |

You can check any side quickly: the two numbers always add up to the number of pages plus one.

A document with 10 pages also needs three sheets, and two places stay empty. They are the back cover and the page inside it. If you want the empty page after the title instead, add a PDF with one blank page and move it there with [Organize PDF](/organize-pdf) first.

## Printing it

1. Put the pages in order. [PDF Pages per Sheet](/pdf-pages-per-sheet) has the layout **Booklet to fold** and saves a new PDF. You can look through it before any paper is used.
2. In the printer dialog, choose double-sided and **Flip on short edge**. On a Mac this is **On (Short Edge)**.
3. Set the size to 100% or "Actual size". The margins are already in the file.
4. Print pages 1 and 2 of the new PDF as a test. Fold that sheet: the first page is on the front, and the second is behind it, the right way up.
5. Print the rest, keep the sheets in their order and fold them all together once.

Adobe Acrobat has a booklet option in its print dialog, and so do some Mac printers. Use either that option or a sorted PDF. With both at once, the pages are sorted twice and nothing fits.

### Without double-sided printing

Print the odd pages of the sorted PDF first. These are the fronts. Put the stack back into the tray and print the even pages. Which way round the paper goes in depends on the printer, so try it with one sheet and a pencil mark in a corner.

## How small does the text get?

This is what our tool makes of an ordinary page, with the margins that printers need:

| Pages | Paper | Size of a page | 12 pt text becomes |
| --- | --- | --- | --- |
| A4 | A4, folded to A5 | 64% | 7.7 pt |
| Letter | Letter, folded | 58% | 7 pt |
| A4 | A3, folded to A4 | 93% | 11.2 pt |

Text under 8 points counts as small print. It works for a program or a manual, but it's tiring in a long text. If you still have the original document, set its page size to A5 before you save the PDF. Then nothing has to shrink that much.

## When something goes wrong

**Every second side is upside down.** The printer flipped on the long edge. Choose the short one.

**The order is wrong, but only after folding.** The sheets got mixed up, or the booklet option of the printer was on as well.

**Inner pages stick out.** Paper has a thickness, and the inner sheets are pushed outward by the outer ones. It's hardly visible with five sheets. From about 15 sheets, which is 60 pages, cut the edge after folding or make two booklets.

**Page numbers are missing or start at the cover.** Add them before you sort the pages, with [Add Page Numbers to PDF](/add-page-numbers-to-pdf). Afterwards, the tool would number the sheets.

## References

- [Apple: choose print options on a Mac](https://support.apple.com/guide/mac-help/choose-print-options-before-you-print-on-mac-mh26678/mac)
- [Adobe: print booklets in Acrobat](https://helpx.adobe.com/acrobat/desktop/print-documents/booklets-posters-banners/print-booklets.html)
