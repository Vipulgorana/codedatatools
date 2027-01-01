---
title: Which CSV to Excel converters keep codes?
description: We put one shop order line through five free CSV to Excel converters. See which kept leading zeros, a long order ID and the + of a phone number.
topic: data
datePublished: 2027-01-01
dateModified: 2027-01-01
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2027-01-01
relatedToolIds: [csv-to-excel]
---

Shop files carry codes that look like numbers but are not: item numbers, barcodes, tracking numbers, order IDs, postal codes and phone numbers. A converter that stores them as numbers can change them.

## The test file

```csv
sku,ean_barcode,upc_barcode,tracking_number,order_id,zip,phone,quantity,price
00417,8901234567894,036000291452,784512369854,7203685477580712345,01234,+4915123456789,12,12.50
```

The order is made up. To repeat the test, save these two lines as a `.csv` file in a text editor, convert it and open the Excel file. Don't open and save the CSV in Excel first.

## What we saw on 1 January 2027

| Converter | Zeros | Order ID | Phone + | Price |
| --- | --- | --- | --- | --- |
| [This site](/csv-to-excel) | Kept | Kept | Kept | 12.5 |
| [CloudConvert](https://cloudconvert.com/csv-to-xlsx) | Lost | Changed | Lost | 12.5 |
| [FreeConvert](https://www.freeconvert.com/csv-to-xlsx) | Lost | Changed | Lost | 12.5 |
| [Zamzar](https://www.zamzar.com/convert/csv-to-xlsx/) | Kept | Changed | Lost | 12.50 |
| [Convertio](https://convertio.co/csv-xlsx/) | Kept | Changed | Lost | 12.5 |

**Zeros** covers the item number `00417`, the UPC `036000291452` and the postal code `01234`. Where they were lost, Excel shows `417`, `36000291452` and `1234`.

**Changed** means Excel reads `7203685477580712345` as `7203685477580710000`. The other digits cannot be recovered from the Excel file.

**Price** was `12.50` in the file. `12.5` is the same amount, shown without its last zero.

All four other converters also stored the EAN, the tracking number and the phone number as numbers. Excel shows these in a short form such as `8.90123E+12`. The digits are still in the cell, and another number format brings them back.

## Why it happens

Excel [keeps 15 digits of a number](https://support.microsoft.com/en-us/excel/keeping-leading-zeros-and-large-numbers), and its General format [shows 12 or more digits in scientific notation](https://support.microsoft.com/en-us/excel/get-started/available-number-formats-in-excel). A number has no leading zero and no `+`, so both are dropped unless the converter keeps them.

Our converter writes codes as text, so Excel leaves them alone. Quantities and prices stay numbers, so you can still add them up.

## How we checked

Each site got the same file, with its settings left as they were. We read the cells inside each downloaded file; what Excel shows follows the Microsoft pages linked above. The other four sites take an upload of your file, while ours converts it in your browser. A site can change, so check your own file before you rely on any of them.

If a file of yours has already changed, see [how to open a CSV without losing zeros](/guides/csv-excel-leading-zeros).
