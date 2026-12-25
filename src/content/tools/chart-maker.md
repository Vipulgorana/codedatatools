---
headings:
  definition: What can you turn into a chart?
  steps: How to make a chart
  examples: Three tables and their charts
  options: Settings of the chart
showExampleSizes: false
definition: |-
  Cells copied from Excel or Google Sheets, a CSV or JSON file, or a whole .xlsx workbook. The tool finds the column with the names, takes the columns with numbers and draws them. You then choose between columns, bars, a line, an area, a pie and a scatter plot.

  The result is a picture for a report, a slide or a web page. It is not linked to your spreadsheet, so make it again when the numbers change.
steps:
  - Paste your table into Data, or upload a .csv, .tsv, .json or .xlsx file.
  - Choose a type under Chart, and give it a Title if it will stand on its own.
  - Below the picture, untick the columns you don't need. Click a color to change it.
  - Select Download PNG for documents and chats, or Download SVG for a website or a design program.
examples:
  - title: Visitors of two museums
    input: |
      Quarter,City museum,Harbor museum
      Q1 2025,18400,9200
      Q2 2025,24100,15800
      Q3 2025,31750,28300
      Q4 2025,22600,11900
    settings:
      title: Visitors in 2025
    note: The first column has no numbers, so it became the labels. Title is set to "Visitors in 2025".
  - title: 'Apartments: size against rent'
    input: |
      area_m2,rent
      34,620
      41,695
      48,810
      52,780
      57,905
      63,940
      68,1080
      74,1035
      81,1190
      90,1310
      104,1460
    settings:
      type: scatter
      xLabel: Area in m²
      yLabel: Rent per month
    note: Chart is set to Scatter plot. The first column of numbers goes on the horizontal axis.
  - title: An answer from an API
    input: |
      {
        "status": "ok",
        "data": [
          { "plan": "Free", "users": { "active": 5210, "paused": 840 } },
          { "plan": "Team", "users": { "active": 1935, "paused": 120 } },
          { "plan": "Business", "users": { "active": 660, "paused": 45 } }
        ]
      }
    settings:
      type: hbar
      arrange: stacked
    note: The rows were found inside "data", and the fields in "users" became two columns. Chart is Bars, Several columns is Stacked.
options:
  - name: Chart
    description: Columns, Bars, Line, Area, Pie or Scatter plot.
  - name: Title and axis names
    description: Optional texts in the picture. The first axis is the one with the labels.
  - name: Several columns
    description: Side by side, stacked on each other, or as shares of 100%. For columns, bars and areas.
  - name: Order
    description: As in the data, by size or by name. For columns, bars and pies.
  - name: Same label twice
    description: Rows with the same label are added up. You can also average or count them, or keep them apart.
  - name: Shape and Background
    description: 960 × 540, 800 × 600 or 720 × 720 pixels before enlarging, on white, transparent or dark.
  - name: First row
    description: Detect decides whether the first row holds column names. Set it yourself if it guesses wrong.
  - name: Sheet of an Excel file
    description: Name or number of the sheet. Empty takes the first one that is not hidden.
  - name: Show values
    description: Writes the numbers next to the bars or points where there is room.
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
  - code: CHART_COUNTED_ROWS
    description: Info. Without a column of numbers, the chart counts how often each value occurs.
  - code: CHART_ROWS_COMBINED
    description: Info. Several rows had the same label and became one.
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
  - code: CHART_TOO_MANY_ROWS
    description: Warning. Bars are drawn for the first 200 rows.
  - code: CHART_SORTED
    description: Info. The rows were not in the order of the dates or numbers on the horizontal axis.
  - code: CHART_THINNED
    description: Info. There were more points than the picture can show.
  - code: CHART_NEGATIVE_SLICES
    description: Warning. Counts the negative values, which cannot be slices.
  - code: CHART_SMALL_SLICES
    description: 'Info. More than eight slices: the smallest were joined.'
faq:
  - question: Which chart should I choose?
    answer: Bars to compare things, a line for something that changes over time, a scatter plot to see whether two numbers are connected. A pie works for a few parts of one whole. If you are not sure, start with bars.
  - question: Can I have two different vertical scales?
    answer: No. Where two lines cross would then depend only on how the scales were chosen, and readers take the crossing for a result. Make two charts and put one above the other.
  - question: Can I edit the chart later?
    answer: 'Open the SVG in Inkscape, Illustrator or Figma: every bar, line and text is a separate object. To change the numbers, make the chart again from your table.'
  - question: Does the chart work without an internet connection?
    answer: Once the page is open, yes. The drawing is made by your browser.
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## How the table is read

- **Numbers** can have thousands separators, a currency sign or a percent sign: `$1,250.00`, `45%` and `1 250` all work. `(300)` is read as minus 300, as in accounting.
- **Decimal commas** are recognized for a whole column. With `12,5` in one row, `1.250` in another row of that column is 1250.
- **Empty cells**, `-` and `n/a` are gaps and not zero.
- **Dates** such as `2025-03-01` get their true place on a line or area chart. Other ways to write a date are used as plain labels, because `03/04/2025` can be in March or April.
- **JSON** can be a list of objects, a list of lists, or an object with names and numbers. Fields inside fields become columns such as `users.active`.

## The colors

The eight colors were tested in this order for people with color blindness, so neighbors stay apart. If you pick your own, look at the picture in gray as well: many printers have only that.

## Chart troubleshooting

**The wrong column is used for the labels.** Choose another one under Labels below the chart, or `(row number)` if no column fits.

**A column is missing.** More than half of its cells are not numbers. Units are the usual reason: write `12` and put "kg" into the column name.

**Everything landed in one column.** The separator was not recognized. Copying the cells straight from the spreadsheet always works.

**The labels are cut off.** Use Bars, where the names stand in lines beside the bars and have more room.

There are pages for one kind of chart with a few more settings: [bar graphs](/bar-graph-maker), [line graphs](/line-graph-maker) and [pie charts](/pie-chart-maker).

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `20 MiB` |
| Updates as you type | Up to `1 MiB` |
| Rows | `100,000`, and `200` for bars |
| Columns in one chart | `8` |
| Largest PNG | 3,840 × 2,160 in the wide shape |

The table is read and drawn by your browser, and nothing in it is sent to our servers. Titles, column names and colors are forgotten when you close the page. Only choices such as the chart type and the shape are kept in your browser.
