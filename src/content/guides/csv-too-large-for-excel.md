---
title: 'CSV too large for Excel: how to open it'
description: 'Excel stops at 1,048,576 rows and drops the rest if you save. How to see all rows, split the file safely, and what to use for millions of them.'
topic: data
datePublished: 2026-12-28
dateModified: 2026-12-28
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-28
relatedToolIds: [csv-splitter, csv-viewer, excel-splitter, csv-to-sql]
---

An Excel sheet holds 1,048,576 rows. If a CSV has more, Excel loads the first ones and warns you about the rest. Don't save the file at that point, because the rows that weren't loaded would be missing from it.

To work with all rows in Excel, load the file with Power Query. To hand it to a program that takes fewer rows, cut it into parts. The [CSV Splitter](/csv-splitter) does that for files up to 20 MiB and repeats the header in each part.

## How much each program holds

| Program | Limit |
| --- | --- |
| Excel, .xlsx or an opened CSV | 1,048,576 rows per sheet |
| Excel, old .xls | 65,536 rows per sheet |
| Google Sheets | 20 million cells or 100 MB for the whole file |

Google counts cells, not rows, and doubled the number in September 2026. With 10 columns, 20 million cells are 2 million rows. With 50 columns, they are 400,000.

A CSV that ends at exactly 65,536 or 1,048,576 lines was probably cut off by one of these programs. Compare it with the source.

## See all rows in Excel

1. Open an empty workbook and choose **Data → From Text/CSV**.
2. Pick the file. In the preview, open the menu beside **Load** and choose **Load To**.
3. Choose **PivotTable Report**, not a table.

The rows then stay in the data model and don't have to fit on a sheet. You can sum and filter all of them. Microsoft describes this way for Excel on Windows.

If you only need part of the data, choose **Transform Data** instead and filter by date or country before you load it.

## Split it into parts

Importers often have a limit of their own, such as 10,000 rows. When you split a file for one, watch three things:

- **The header has to be in every part.** Otherwise the first row of part two becomes its header.
- **A row can be longer than a line.** Text in quotes may contain line breaks. A tool that counts lines can cut such a row in two.
- **Leave room for the header.** For one Excel sheet, 1,048,575 rows of data and the header are the maximum. A round million is easier.

The [CSV Splitter](/csv-splitter) looks after the first two and copies every value as it is. For an Excel file, there is the [Excel Splitter](/excel-splitter).

## A file of any size, with Python

Above 20 MiB, use a script. This one reads one row at a time, so the size of the file doesn't matter:

```python
import csv

ROWS = 500_000

with open("big.csv", newline="", encoding="utf-8") as source:
    reader = csv.reader(source)
    header = next(reader)
    part = None
    for i, row in enumerate(reader):
        if i % ROWS == 0:
            if part:
                part.close()
            part = open(f"part-{i // ROWS + 1:03}.csv", "w", newline="", encoding="utf-8")
            writer = csv.writer(part)
            writer.writerow(header)
        writer.writerow(row)
    if part:
        part.close()
```

We gave it 1.2 million rows, 1,200 of them with a line break inside. It took under a second and wrote three parts with 500,000, 500,000 and 200,000 rows, none of them cut. The command `wc -l`, which counts lines, had said 1,201,201.

The well-known `split -l` counts lines too. It's fine for a file without line breaks in its values, but it doesn't repeat the header.

## For millions of rows, use a database

If you come back to the data more than once, don't fight the sheet. SQLite is a single file, needs no server and reads a CSV with one command in its shell. The first row becomes the column names:

```text
.import --csv big.csv orders
```

After that, `SELECT country, SUM(price) FROM orders GROUP BY country;` answers what a pivot table would. A small table can go into an existing database as `INSERT` statements with [CSV to SQL](/csv-to-sql).

## Opening parts without losing digits

Excel changes values when you open a CSV with a double-click, whatever its size. Leading zeros disappear and long IDs are rounded. The guide on [CSV files and leading zeros](/guides/csv-excel-leading-zeros) shows how to avoid that. To look into a part without Excel, use the [CSV Viewer](/csv-viewer), which opens up to 10 MiB.

## References

- [Microsoft: What to do if a data set is too large for the Excel grid](https://support.microsoft.com/en-us/excel/what-to-do-if-a-data-set-is-too-large-for-the-excel-grid)
- [Google: Files you can store in Google Drive](https://support.google.com/drive/answer/37603)
- [Google: Doubled cell limits in Google Sheets](https://workspaceupdates.googleblog.com/2026/09/doubled-cell-limits-in-google-sheets-now-generally-available.html)
- [RFC 4180: Common format for CSV files](https://www.rfc-editor.org/rfc/rfc4180)
- [SQLite: Command line shell](https://sqlite.org/cli.html#importing_files_as_csv_or_other_formats)
