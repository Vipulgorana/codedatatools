---
title: 'QR codes with a logo: how much can you cover?'
description: We covered, shrank and recolored QR codes until two readers failed. See how large a logo can be, why the border matters and how to size a print.
topic: images
datePublished: 2026-12-24
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds:
  - qr-code-generator
  - svg-to-png
  - qr-code-scanner
---

Keep a logo in the middle below a quarter of the width of the code, and choose the highest error correction. Leave a plain border of four squares, print dark on light, and test the final print with two phones. Most codes that don't scan break one of these rules.

You can make the code with our [QR Code Generator](/qr-code-generator): set Error correction to Highest and leave Margin at 4. It has no function for the logo, so you add that in an image editor.

The numbers below come from our own tests. We made the codes with a program and read them with ZXing and OpenCV, two free libraries that many scanners are built on. A phone in bad light does worse, so treat the results as limits and not as targets.

## How large can a logo be?

QR codes contain spare data, so part of the picture may be missing. The levels promise 7, 15, 25 and 30%. People take that as the area they can cover, and it is much less. We put a white square over the center of a code for `https://example.com/menu` and made it larger until reading failed:

| Error correction | Largest logo, by width | By area |
| --- | --- | --- |
| Low (L), 7% | 23% | 5% |
| Medium (M), 15% | 23% | 5% |
| High (Q), 25% | 34% | 12% |
| Highest (H), 30% | 40% | 16% |

The percentages count damaged blocks of eight squares, and a logo damages every block that it touches, even at one corner. Finding out which blocks are damaged also uses up part of the spare data.

At the limit there is nothing left for dirt, glare or a crumpled corner. A logo with 20 to 25% of the width covers about a third of that area at level H and leaves the rest for real life. Never cover the three large squares in the corners. The reader finds the code by them.

## A short link beats every other trick

More text means more squares, and in the same space each square gets smaller:

| Content | Characters | Squares per side at level M |
| --- | --- | --- |
| Short link | 24 | 25 |
| Wi-Fi with a password | 49 | 33 |
| Link with tracking parameters | 114 | 45 |
| Contact with phone and email | 140 | 49 |

Error correction has a price as well. The contact needs 45 squares per side at level L and 65 at level H. If there is no logo, level M is enough for most uses.

## How large to print it

What counts is how many pixels of the camera picture fall on one square. We shrank, turned and blurred two codes, added noise and tried each 20 times:

| Pixels per square | Short link, read by ZXing and OpenCV | Long link |
| --- | --- | --- |
| 1.5 | 2 and 0 of 20 | 1 and 0 of 20 |
| 2 | 15 and 1 | 12 and 0 |
| 2.5 | 18 and 14 | 20 and 1 |
| 3 | 20 and 20 | 20 and 20 |

So a code with more squares has to be printed larger to be read from the same place. With its border, the long link above is 53 squares wide and the short one 33. If the short one works at 3 cm, the long one needs about 5 cm.

A common rule of thumb is a tenth of the distance: 3 cm for a table, 20 cm for a poster that is read from two meters away. Take more if the code has many squares.

## Border and colors

**The border is part of the code.** On a dark background, neither reader found a code without a border. One square of white was enough in our clean picture. The standard asks for four, and on a busy photo you will need them.

**Gray is fine, light gray is not.** Black on white and medium gray on white were read by both. With very light gray (`#ebebeb`) on white, one of the two failed.

**Don't invert it.** White on black was read by ZXing and not by OpenCV. Some phones manage it and others don't, so you would lose a part of your visitors without knowing.

## Before you print a thousand

1. Use an address on your own site that you can redirect later. A printed code cannot be changed.
2. Download the SVG, so that the print shop can scale it without blur.
3. Print one copy in the final size, on the final paper.
4. Scan it with an iPhone and an Android phone, from the place where people will stand.

The [QR Code Generator](/qr-code-generator) sets the error correction, the border and the colors, and warns when the contrast is too low. If a program does not accept SVG, [SVG to PNG](/svg-to-png) makes a picture with the width you need.

## References

- [DENSO WAVE: error correction in QR codes](https://www.qrcode.com/en/about/error_correction.html)
- [DENSO WAVE: the border (margin)](https://www.qrcode.com/en/howto/code.html)
- [ZXing-C++](https://github.com/zxing-cpp/zxing-cpp)
- [OpenCV: QRCodeDetector](https://docs.opencv.org/4.x/de/dc3/classcv_1_1QRCodeDetector.html)
