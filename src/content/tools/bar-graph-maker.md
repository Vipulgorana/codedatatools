---
headings:
  definition: Which bars fit your numbers?
  steps: How to make a bar graph
  examples: Bar graphs from real tables
  options: Bar settings
showExampleSizes: false
definition: |-
  Upright bars suit a few short names, such as months or years. Sideways bars suit long names, such as countries or products, because each name gets a line of its own.

  With more than one column of numbers, the bars stand side by side to compare single values, or on top of each other to compare the totals.
steps:
  - Paste the table with names in one column and numbers in the others, or drop an Excel or CSV file.
  - Set Direction to Upright or Sideways.
  - With several columns, choose Side by side, Stacked or Shares of 100%.
  - Set Order to Largest first for a ranking, then save the picture with Download PNG or Download SVG.
examples:
  - title: A ranking with long names
    input: |
      river	length_km
      Volga	3530
      Danube	2850
      Ural	2428
      Dnieper	2201
      Don	1870
      Pechora	1809
      Kama	1805
    settings:
      type: hbar
      sort: desc
      title: Longest rivers in Europe, in kilometers
    note: These are tab-separated cells, the way a spreadsheet copies them. Direction is Sideways.
  - title: Electricity by source
    input: |
      Year;Wind;Solar;Hydro
      2022;41,2;18,9;12,5
      2023;46,8;22,4;14,1
      2024;45,1;26,7;15,6
      2025;49,3;31,2;13,8
    settings:
      arrange: stacked
      yLabel: TWh
    note: Semicolons and decimal commas come from a European spreadsheet. Several columns is Stacked, so the top of a bar shows the total.
options:
  - name: Direction
    description: Upright or Sideways. The picture grows in height when many sideways bars need room.
  - name: Title and axis names
    description: Say what is counted and in which unit. The value axis is the one with the numbers.
  - name: Several columns
    description: Side by side, Stacked, or Shares of 100% when only the mix matters and not the size.
  - name: Order
    description: Largest or smallest first uses the total of a row. By name puts 9 before 10.
  - name: Same label twice
    description: Add up, Average, Count rows or Keep apart. Useful for a list of single sales.
  - name: Shape and Background
    description: 960 × 540, 800 × 600 or 720 × 720 pixels before enlarging.
  - name: First row
    description: Tells whether the first line holds the column names.
  - name: Sheet of an Excel file
    description: Name or number of the sheet, if it is not the first.
  - name: Show values
    description: On by default. A number is left out where it would run into the next one.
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
  - code: CHART_VALUES_HIDDEN
    description: Info. Some values have no room in the picture and are only in the table.
  - code: CHART_TOO_MANY_ROWS
    description: Warning. Bars are drawn for the first 200 rows.
faq:
  - question: Is a bar graph the same as a histogram?
    answer: No. A histogram counts how many values fall into ranges such as 0 to 10 and 10 to 20, and its bars touch. This tool draws one bar for each name in your table.
  - question: Why do the bars always start at zero?
    answer: The length of a bar is the number. If the axis started at 90, a bar for 100 would look twice as long as one for 95. To show small changes, use a line graph.
  - question: How do I make a single bar stand out?
    answer: Put its value into a second column, leave the first one empty in that row, and choose Stacked. The two columns can have different colors.
  - question: Can I copy the graph straight into Word or PowerPoint?
    answer: Yes. Select Copy PNG and paste it there. For a sharper print, choose a larger PNG size before you copy.
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Side by side or stacked?

| You want to show | Choose |
| --- | --- |
| Which shop sold more in May | Side by side |
| How the total grew, and roughly who contributed | Stacked |
| How the mix changed, whatever the total | Shares of 100% |

In a stack only the lowest color starts at the same line, so only that one is easy to compare. Put the most important column first in your table.

## Bar graph troubleshooting

**Product numbers or IDs are drawn as bars.** That happens when no column holds names. Choose the right column under Labels below the picture.

**Some bars have no number on them.** The numbers would overlap. Set Shape to Wide, choose Sideways, or show fewer columns.

**Months are in the wrong order.** Order is set to By name, so April comes first. As in the data keeps the order of your rows.

**Only some of my rows are there.** Up to 200 rows get a bar. Sort by Largest first to see the ones that matter, or use the [Line Graph Maker](/line-graph-maker) for long series.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `20 MiB` |
| Updates as you type | Up to `1 MiB` |
| Rows with bars | `200` |
| Columns of numbers | `8` |

The graph is drawn on your device. We don't receive the table or the picture, and there is no watermark on it.
