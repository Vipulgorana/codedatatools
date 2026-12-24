---
headings:
  definition: How does JSON become CSV?
  steps: Convert JSON to CSV
  examples: Example conversions
  options: Delimiter, nesting and formula options
showExampleSizes: false
definition: |-
  JSON to CSV turns an array of objects into a table. Each object becomes a row and each field name becomes a column, in the order in which the names first appear.

  A field inside a nested object gets a column such as user.city. Values are copied as text, so an ID with more than 16 digits is not rounded on the way into the file.
steps:
  - Paste a JSON array of objects into Input JSON, or upload a .json file. A single object works too and gives one row.
  - Choose a delimiter and the other settings.
  - The table appears on the right, with any warnings above it. A file above 512 KiB is converted when you select Convert to CSV.
  - Copy the text or download it. An uploaded orders.json is saved as orders.csv.
examples:
  - title: Orders with a nested user
    input: |
      [
        {"id": 90071992547409931, "user": {"name": "Lindqvist, Maja", "city": "Malmö"}, "total": 149.50},
        {"id": 90071992547409932, "user": {"name": "Osei Ltd"}, "total": 20.00, "coupon": "WINTER"}
      ]
    note: 'The name that contains a comma is quoted. The second order has no city, so that cell is empty, and coupon becomes the last column because it first appears in the second object.'
  - title: Lists, null and empty values
    input: '[{"sku":"TEE-M","tags":["cotton","sale"],"weight":null,"note":""}]'
    note: 'The tags array stays together in one cell as JSON text. After conversion you can no longer tell null from an empty string, because CSV has only text and both become an empty cell.'
options:
  - name: 'Delimiter: Comma (default), Semicolon or Tab'
    description: 'Choose the semicolon if your spreadsheet uses a decimal comma, as Excel does in many European locales. Tab gives TSV, which pastes cleanly into a sheet.'
  - name: Nested objects
    description: 'Flatten with dot paths (default) makes one column per nested field. Keep compact JSON string puts the whole nested object into one cell, which is useful when another program will parse it again.'
  - name: Header row (on by default)
    description: Turn it off when you append rows to a file that already has a header.
  - name: Protect formulas (off by default)
    description: 'Adds an apostrophe in front of cells that start with =, +, - or @, which a spreadsheet could run as a formula. Negative numbers are changed as well, so use it for files that people will open, not for imports.'
  - name: Update as you type
    description: Converts shortly after you stop typing, for input up to 512 KiB.
errorReference:
  - code: CSV_UNSUPPORTED_SHAPE
    description: 'The input is an empty list, a single value, or a list with something other than objects in it.'
  - code: CSV_FORMULA_INJECTION
    description: 'Warning. A header or cell starts with =, +, - or @, which a spreadsheet may run as a formula. Check the cells or turn on Protect formulas.'
  - code: JSON_LINES
    description: 'Notice. The input has one JSON value per line. Each record becomes a row.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning. A key repeats in one object. The second value gets its own column, such as key (2).'
  - code: OUTPUT_TOO_LARGE
    description: 'The CSV would be larger than 20 MiB or have more than 5,000 columns.'
  - code: INPUT_TOO_COMPLEX
    description: 'The input has more than 2,000,000 values.'
  - code: INPUT_TOO_DEEP
    description: 'The input is nested more than 2,500 levels deep.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 10 MiB.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: INPUT_INVALID_UTF8
    description: 'The file is not UTF-8 text. Save it as UTF-8 and upload it again.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'There is an unexpected character or a special space outside a string.'
  - code: JSON_UNEXPECTED_END
    description: 'The text ends before the JSON is complete.'
  - code: JSON_TRAILING_COMMA
    description: 'There is a comma right before } or ].'
  - code: JSON_MISSING_COMMA
    description: 'A comma is missing between two items or entries.'
  - code: JSON_MISSING_COLON
    description: 'A colon is missing between a key and its value.'
  - code: JSON_EXPECTED_KEY
    description: 'A key has no double quotes around it.'
  - code: JSON_INVALID_NUMBER
    description: 'The number is written in a way JSON does not know, such as +1 or .5.'
  - code: JSON_INVALID_ESCAPE
    description: 'A backslash is followed by a character that JSON does not allow there.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'A string contains a real line break or tab. Write \n or \t instead.'
  - code: JSON_UNTERMINATED_STRING
    description: 'A string has no closing quote.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'JSON has no comments. Remove them.'
  - code: JSON_TRAILING_CONTENT
    description: 'There is more text after the end of the JSON value.'
faq:
  - question: What JSON structure can I convert to CSV?
    answer: 'An array of objects, or one object. A list of plain values such as [1, 2] has no field names, so it is refused. If the records sit inside a wrapper such as {"data": [...]}, copy only the array.'
  - question: How are arrays inside an object converted?
    answer: 'They are written into one cell as JSON text, for example ["cotton","sale"]. The tool does not create one row per array item. If you need that, reshape the data first so that each item is its own object.'
  - question: Why do long numbers change when I open the CSV in Excel?
    answer: 'The file has the full number, but Excel keeps only 15 significant digits when it reads a cell as a number. Import the file through Data and set that column to Text instead of opening the file with a double click.'
  - question: Is it safe to open the CSV in a spreadsheet?
    answer: 'Check the warnings first. If a value starts with =, +, - or @, Excel and Google Sheets may treat it as a formula. That matters when the text came from your users. The apostrophe option makes such cells plain text.'
  - question: Can I convert the CSV back to the same JSON?
    answer: 'Not always. The CSV no longer records which cells were numbers, which were null and which were missing. CSV to JSON gives you rows again, and its Nest dotted names option rebuilds objects from names such as user.city.'
relatedGuideIds:
  - open-json-file
  - fix-invalid-json
  - large-numbers-in-json
  - garbled-characters
  - csv-excel-leading-zeros
  - json-lines
review:
  status: approved
  reviewer: Founder
  date: 2026-12-16
---

## How fields become columns

- Columns are the union of all fields. A field that exists in only one record still gets a column, and the other rows are empty there.
- Nested objects are followed to the last level, so `{"a":{"b":{"c":1}}}` becomes `a.b.c`. An empty object is written as `{}`.
- If two fields end up with the same column name, the second is numbered. `[{"a.b":1,"a":{"b":2}}]` gives the columns `a.b` and `a.b (2)`. A key that is repeated in one object is treated the same way and also produces a warning.
- Cells that contain the delimiter, a quote or a line break are put in double quotes, and quotes inside them are doubled, as [RFC 4180](https://www.rfc-editor.org/rfc/rfc4180#section-2) describes.
- Rows end with a line feed. RFC 4180 specifies CRLF, but common spreadsheets and CSV libraries read both.

## Spreadsheet formulas in exported data

Someone who types `=HYPERLINK(...)` into a form on your site can have it run on a colleague's computer when the export is opened. This is known as [CSV injection](https://owasp.org/www-community/attacks/CSV_Injection).

The converter leaves values alone by default and warns you. With the apostrophe option on, `[{"balance":-5,"note":"=SUM(A1)"}]` becomes:

<pre tabindex="0"><code>balance,note
'-5,'=SUM(A1)</code></pre>

The formula is now harmless, and the number is now text.

## Troubleshooting a JSON to CSV conversion

**Everything ended up in one cell.** The top level is an object with the list inside it. `{"items":[{"id":1}]}` is one record with one field. Paste only the part from `[` to `]`.

**"Item 0 of the list is not an object but number."** The list holds plain values. Give each one a name, for example `[{"value":1},{"value":2}]`.

**The file has one JSON object per line.** This is called JSON Lines or NDJSON. Paste it as it is: each record becomes a row.

**`00123` shows as `123`.** The zeros are in the CSV. The spreadsheet removed them when it read the column as numbers, so import that column as text.

**Accented letters look wrong in Excel.** The download is UTF-8 without a byte order mark, and Excel may guess a different encoding when you double-click the file. Use **Data → From Text/CSV** and choose UTF-8.

If the JSON itself has a syntax error, the message gives the line and column. The [JSON Validator](/json-validator) shows the same error without converting anything.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB`. Copy and Download still give you everything |
| CSV size | `20 MiB` |
| Columns | `5,000` |

Input above `128 KiB` runs in a background thread for at most `30 s`.

Customer exports often contain personal data. The conversion happens in your browser and the records are not sent to our servers, but the downloaded file is an ordinary unprotected file on your computer. To go the other way, use [CSV to JSON](/csv-to-json).
