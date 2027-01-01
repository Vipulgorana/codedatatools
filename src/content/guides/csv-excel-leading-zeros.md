---
title: 'Open a CSV in Excel without losing zeros'
description: Excel turns 01234 into 1234, long IDs into 7.2E+18 and SEP1 into a date. How to open a CSV as text, and how to check whether the file is still intact.
topic: data
datePublished: 2026-12-24
dateModified: 2027-01-01
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [csv-to-excel, excel-to-csv, csv-to-json, json-to-csv, csv-viewer]
---

Don't open the file with a double-click. In an empty workbook choose **Data → From Text/CSV**, and set the columns with codes to **Text**. The CSV file itself still has every digit, as long as nobody has saved it from Excel.

Or let [CSV to Excel](/csv-to-excel) make the workbook. It stores ZIP codes with a leading zero, barcodes and long IDs as text, so you can open the result with a double-click.

## What gets lost

A CSV file has no types. It can't say that `01234` is a ZIP code and not a number, so a spreadsheet guesses. We saved one row with typical values and opened it in LibreOffice Calc 24.2 with the default settings:

| In the file | In the spreadsheet |
| --- | --- |
| `01234` (ZIP code) | 1234 |
| `7203685477580712345` (order ID) | 7.20368547758071E+018 |
| `3E10` (part number) | 30000000000 |
| `+4915123456` (phone number) | 4915123456 |
| `12.50` (price) | 12.5 |
| `1.10` (version) | 1.1 |

Excel makes the same kinds of changes and adds one: letters and digits that look like a date, such as `JAN1`, become a date. It keeps 15 digits of a number and replaces the rest with zeros. After that, no format brings the digits back. Changing the cells to Text later only turns the damaged number into text.

## Barcodes and tracking numbers

Product and order files have the same problem, and it is easy to miss. On 1 January 2027 we made one order line with invented numbers. We opened it in LibreOffice Calc 24.2 with the default settings, and we also converted it with [CSV to Excel](/csv-to-excel):

| Column | In the file | Opened as a CSV | From CSV to Excel |
| --- | --- | --- | --- |
| SKU | `00417` | `417` | `00417` |
| UPC barcode, 12 digits | `036000291452` | `36000291452` | `036000291452` |
| EAN barcode, 13 digits | `8901234567894` | `8901234567894` | `8901234567894` |
| Tracking number | `784512369854` | `784512369854` | `784512369854` |
| Order ID | `7203685477580712345` | `7.20368547758071E+018` | `7203685477580712345` |

The UPC barcode lost its first digit, so it no longer matches the one on the product. The EAN barcode and the tracking number came through in LibreOffice. Excel is less kind to them: it [shows numbers with 12 or more digits](https://support.microsoft.com/en-us/office/available-number-formats-in-excel-0afe8f52-97db-41f1-b972-4b46e9f1e8d2) in the short form, such as `8.90123E+12`. The digits are still in the cell, but a CSV file saved from Excel [gets the values as they are displayed](https://support.microsoft.com/en-us/excel/excel-formatting-and-features-that-are-not-transferred-to-other-file-formats). An upload to a shop then contains `8.90123E+12` instead of the barcode.

In the workbook from CSV to Excel these columns are text, so Excel has nothing to shorten. Quantity and price stay numbers, and you can add them up.

Before you upload a file that was edited in Excel, open it in a text editor and compare one barcode with the product.

## In Excel

1. Open an empty workbook and select **Data → From Text/CSV**.
2. Choose the file. In the preview, select **Edit** or **Transform Data**.
3. Click the header of the ZIP or ID column. Hold Ctrl to pick several.
4. Select **Home → Data Type → Text**. If Excel asks, choose **Replace Current**.
5. Select **Close & Load**.

In Excel 2024 and Microsoft 365 you can also turn the guessing off for good, under **File → Options → Data → Automatic Data Conversion**. On a Mac it is under **Excel → Preferences → Edit**. The four boxes there cover leading zeros, long numbers, the letter E and dates. Then a double-click is fine, too.

## In LibreOffice and Google Sheets

LibreOffice shows a window before it opens a CSV file. Click a column in the preview and set **Column type** to **Text**. We did this with the first three columns of our row, and they arrived unchanged.

In Google Sheets use **File → Import** and clear the box **Convert text to numbers, dates, and formulas**.

## Has somebody already saved it?

Saving writes the changed values back into the CSV file. Open the file in a text editor and look:

- ZIP codes with four digits, or phone numbers without a plus sign
- IDs that end in a row of zeros, or contain `E+`
- Dates where part numbers should be

If you find these, go back to the original export. The digits can't be calculated from what is left.

## If you create the CSV

People will open your file with a double-click, whatever you tell them. A few things help:

- **Offer an .xlsx file for people and a CSV file for programs.** An Excel file can say that a column is text. [CSV to Excel](/csv-to-excel) makes one and keeps leading zeros and long IDs.
- **Don't write `="01234"`.** Excel then keeps the zero, but every other program gets the equals sign and the quotes as part of the value.
- **Give IDs a letter**, such as `C-01234`, if you can still decide. No program takes that for a number.
- **Quotes don't help.** In `"01234"` they only mark where the field begins and ends. We tried it, and the zero was gone.

## Move the data without a spreadsheet

If the data only has to go from one program to another, leave the spreadsheet out. The [CSV to JSON Converter](/csv-to-json) keeps leading zeros and long numbers as text, and the [JSON to CSV Converter](/json-to-csv) writes every digit it gets.

## References

- [Microsoft: Keeping leading zeros and large numbers](https://support.microsoft.com/en-us/excel/keeping-leading-zeros-and-large-numbers)
- [Microsoft: Set automatic data conversions](https://support.microsoft.com/en-us/excel/set-automatic-data-conversions)
- [LibreOffice: Text import](https://help.libreoffice.org/latest/en-US/text/shared/00/00000208.html)
- [RFC 4180: Common format for CSV files](https://www.rfc-editor.org/rfc/rfc4180)
