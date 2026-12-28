---
heading: Which converter do you need?
---

| You have | You want | Use |
| --- | --- | --- |
| A CSV export | A workbook for a colleague, with nothing damaged | [CSV to Excel](/csv-to-excel) |
| An .xlsx file | Text that a program or a database can import | [Excel to CSV](/excel-to-csv) |
| A CSV export | Data for an API or a script | [CSV to JSON](/csv-to-json) |
| A file you only want to look at | A table to sort and filter | [CSV Viewer](/csv-viewer) |
| Rows for a database | `INSERT` statements | [CSV to SQL](/csv-to-sql) |
| A table for a README | Markdown | [CSV to Markdown Table](/csv-to-markdown) |
| A file with too many rows | Several smaller ones | [CSV Splitter](/csv-splitter) or [Excel Splitter](/excel-splitter) |
| JSON from an API | Rows for a spreadsheet | [JSON to CSV](/json-to-csv) |

## Why double-clicking a CSV is risky

A CSV has no types. Excel decides for every cell what it is, turns `02139` into 2139 and `1E5` into 100000, and writes that back when you save. Convert the file first and open the result, or import the CSV through **Data > From Text/CSV**, where you can set a column to text.

## Semicolons are normal

In countries that write 3,5 for three and a half, the comma is taken, so spreadsheets there separate the values with a semicolon. The file is still called CSV. All converters here recognize it.
