---
headings:
  definition: 'Loading a spreadsheet into a database'
  steps: 'Make SQL from CSV'
  examples: 'Orders and postal codes'
  options: 'Database and table'
showExampleSizes: false
definition: |-
  This writes a CREATE TABLE statement and the INSERT rows for a CSV file or cells pasted from a spreadsheet.

  It reads the values to choose column types, and keeps numbers with a leading zero as text so that postal codes and IDs survive.
steps:
  - 'Paste the CSV or drop the file.'
  - 'Choose the database and name the table.'
  - 'Check the column types, then copy or download the SQL.'
examples:
  - title: 'A short order list'
    input: |-
      id,name,price,ordered_on
      1,Oat milk,2.49,2025-11-03
      2,"Rye, sliced",3.10,
      3,O'Neil cola,1,2025-11-05
    note: 'The apostrophe is doubled and the missing date becomes NULL.'
  - title: 'Postal codes with a semicolon'
    input: |-
      zip;city
      02139;Cambridge
      10001;New York
    note: '02139 stays text, so the zero is not lost.'
options:
  - name: 'Database'
    description: 'PostgreSQL, MySQL and MariaDB, SQLite or SQL Server.'
  - name: 'Table name'
    description: 'A schema can stand in front, as in sales.orders.'
  - name: 'Delimiter'
    description: 'Found by itself, or set it.'
  - name: 'Header row'
    description: 'The first row names the columns.'
  - name: 'Create the table'
    description: 'Turn it off when the table exists.'
  - name: 'Empty means NULL'
    description: 'Off, empty text cells are written as empty text.'
errorReference:
  - code: CSV_NO_RECORDS
    description: 'There are no rows.'
  - code: CSV_UNTERMINATED_QUOTE
    description: 'A quote is opened and never closed.'
  - code: CSV_TEXT_AFTER_QUOTE
    description: 'Text follows a closing quote.'
  - code: CSV_DELIMITER_DETECTED
    description: 'Info. A delimiter other than the comma was found.'
  - code: SQL_UNEVEN_ROW
    description: 'A row has more or fewer values than the first.'
  - code: SQL_COLUMN_RENAMED
    description: 'Warning. A column name was changed, because it occurred twice or was too long.'
  - code: SQL_NUL_REMOVED
    description: 'Warning. Zero characters were taken out, because SQL text cannot carry them.'
  - code: SQL_TABLE_TOO_WIDE
    description: 'Warning. The columns may not fit into one row of the database.'
  - code: INPUT_TOO_LARGE
    description: 'The CSV is larger than 10 MiB.'
  - code: OUTPUT_TOO_LARGE
    description: 'The SQL would be too large.'
faq:
  - question: 'Are the types always right?'
    answer: 'They fit the rows you pasted. Look at the CREATE TABLE before you rely on it, for example if later data holds longer text.'
  - question: 'Is the SQL safe to run?'
    answer: 'Values are quoted and escaped for the chosen database. Still read a script before running it on real data.'
  - question: 'Which versions was it run on?'
    answer: 'PostgreSQL 17, MySQL 8.4, MariaDB 11, SQL Server 2022 and SQLite.'
  - question: 'How large can the file be?'
    answer: '10 MiB. For more, the import command of the database is faster.'
relatedGuideIds: [csv-too-large-for-excel]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Types that are written

Whole numbers, decimals, true and false, dates, date with time, and text. A column with mixed values is text.

## Import troubleshooting

**Relation already exists.** Turn off Create the table, or choose another name.

**Date values fail.** Only the form 2025-11-03 is written as a date. Other layouts stay text.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `1 MiB` |
| Output preview | Up to `1 MiB` |

The file is converted in your browser and not sent to our servers or to any database.
