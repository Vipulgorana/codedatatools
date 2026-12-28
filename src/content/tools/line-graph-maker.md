---
headings:
  definition: A line graph that keeps gaps between dates
  steps: How to make a line graph
  examples: Line graphs you can try
  options: Line settings
showExampleSizes: false
definition: |-
  Paste dates and numbers, and the points are placed where they belong in time. If you measured on Monday, Tuesday and then three weeks later, the picture shows the three weeks.

  Spreadsheets often give each row the same distance, which makes a slow change look sudden. A day without a value stays a gap in the line, unless you ask for Join gaps.
steps:
  - Paste a table with a date, year or other step in the first column and one or more columns of numbers.
  - Name the axes, so that readers see what was measured and in which unit.
  - Point at the graph to read all values of one date.
  - Untick lines you don't need, then select Download PNG or Download SVG.
examples:
  - title: Water level with missing days
    input: |
      date,Upper gauge,Lower gauge
      2025-05-02,1.82,2.41
      2025-05-05,1.94,2.47
      2025-05-06,2.31,
      2025-05-07,2.85,
      2025-05-09,2.67,3.52
      2025-05-12,2.20,3.18
      2025-05-19,1.91,2.66
      2025-05-30,1.78,2.39
    settings:
      yLabel: Meters
    note: The lower gauge has no values on May 6 and 7, so its line has a gap. The last points are farther apart, because more days passed.
  - title: Growth on a logarithmic scale
    input: |
      year,downloads
      2016,310
      2017,1250
      2018,4900
      2019,16300
      2020,71000
      2021,248000
      2022,905000
      2023,2100000
      2024,3900000
      2025,5200000
    settings:
      log: true
      title: Downloads per year
    note: Logarithmic scale is on. The straight part means that the number grew by about the same factor each year, and the bend at the end shows it slowing down.
options:
  - name: Fill
    description: Lines only, or a light area below each line.
  - name: Title and axis names
    description: The label axis is the horizontal one, usually the time.
  - name: Shape and Background
    description: A wide shape suits long periods. Transparent and dark fit into slides.
  - name: First row
    description: Set to Data if your first row already holds values.
  - name: Sheet of an Excel file
    description: Name or number of the sheet, if it is not the first.
  - name: Start at zero
    description: Off by default, so that small changes stay visible. An area always starts at zero.
  - name: Logarithmic scale
    description: Each step multiplies the value, for example 10, 100, 1,000. Zero and negative values cannot be shown.
  - name: Mark the points
    description: Dots on the measured values, up to 40 rows.
  - name: Join gaps
    description: Draws the line across missing values.
  - name: Show values
    description: Writes the numbers above the points where there is room.
errorReference:
  - code: CHART_EMPTY
    description: There are no filled cells, or only column names without rows.
  - code: CHART_FILE_UNREADABLE
    description: The file is an old .xls, has a password, is damaged, or is neither UTF-8 text nor an .xlsx workbook.
  - code: CHART_SHEET_NOT_FOUND
    description: The workbook has no sheet with that name. The message lists the names.
  - code: CHART_OTHER_SHEETS
    description: Info. The workbook has several sheets, and this names the one in use.
  - code: CHART_TEXT_BROKEN
    description: The text contains half of a character pair.
  - code: CHART_JSON_INVALID
    description: The input starts like JSON but has a syntax error at this place.
  - code: CHART_JSON_NO_ROWS
    description: The JSON is correct but holds no list or object with values.
  - code: CHART_CSV_INVALID
    description: A quote in the CSV is never closed, or text follows a closing quote.
  - code: CHART_TOO_LARGE
    description: The input is larger than 20 MB.
  - code: CHART_ROW_LIMIT
    description: Warning. There are more than 100,000 rows, and the first 100,000 are used.
  - code: CHART_NO_NUMBERS
    description: No column holds numbers, or nothing is left that can be drawn.
  - code: CHART_NOTHING_SELECTED
    description: Every column is switched off.
  - code: CHART_NOT_A_NUMBER
    description: Warning. Counts the cells in a number column that could not be read, with an example.
  - code: CHART_TOO_MANY_COLUMNS
    description: Warning. Eight columns are drawn at most.
  - code: CHART_NEGATIVE_SHARES
    description: Shares of 100% cannot be made from negative values.
  - code: CHART_NO_LOG
    description: Info. Stacked values cannot use a logarithmic scale.
  - code: CHART_LOG_SKIPPED
    description: Warning. Counts the values of zero or less, which a logarithmic scale cannot show.
  - code: CHART_VALUES_HIDDEN
    description: Info. Some values have no room in the picture and are only in the table.
  - code: CHART_SORTED
    description: Info. The rows were not in the order of the dates or numbers on the horizontal axis.
  - code: CHART_THINNED
    description: Info. There were more points than the picture can show.
faq:
  - question: Which date formats can be placed on a time axis?
    answer: 2025-05-09, 2025-05 and 2025-05-09 14:30, also with a time zone such as Z or +02:00. Years alone work too. If one row has another format, all rows are treated as names with the same distance.
  - question: Are peaks lost when I have thousands of rows?
    answer: No. When there are more points than the picture has room for, the lowest and the highest value of every small stretch are kept. Averages would hide a short spike.
  - question: Can a line graph start above zero?
    answer: Yes, unlike bars. A line shows the change and not the length. Say so in the axis name if the difference is small, or turn on Start at zero.
  - question: How do I compare two things with different units?
    answer: Make two graphs with the same dates and put one above the other. Or turn both into an index that starts at 100, and draw them together.
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Dates in other formats

`05/09/2025` is May 9 in the United States and September 5 in most of Europe, so the tool does not guess. To change a column in Excel or Google Sheets, set its number format to `yyyy-mm-dd` and copy the cells again. [Excel to CSV](/excel-to-csv) writes dates that way by itself.

Months such as `Jan`, `Feb` and `Mar` need no change. They keep the order of your rows and get equal distances.

## Line graph troubleshooting

**The line jumps back and forth.** It shouldn't with dates, since rows are sorted by date first. With names on the axis, the order of your rows counts.

**All lines but one are flat at the bottom.** One column is much larger than the others. Untick it, or use a logarithmic scale.

**There is a single dot and no line.** The values before and after it are missing. Turn on Join gaps to connect the dots.

**The date column is drawn as a line.** It holds plain numbers such as 45786, which is how Excel stores dates inside. Copy the cells with a date format, or choose the column under Labels.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `20 MiB` |
| Updates as you type | Up to `1 MiB` |
| Rows | `100,000` |
| Lines | `8` |
| Rows with dots | `40` |

Measurements and dates are handled in the memory of this tab. They are not sent anywhere, and closing the tab deletes them.
