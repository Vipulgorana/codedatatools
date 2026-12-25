---
headings:
  definition: From a list to slices
  steps: How to make a pie chart
  examples: Example pie charts
  options: Settings for the slices
showExampleSizes: false
definition: |-
  Write a name and a number on each line, separated by a comma, and you get a pie chart. You don't have to work out percentages: enter the amounts, and each slice gets its share of the total.

  Shares are rounded to one decimal so that together they are exactly 100. Many programs round each one alone and end up at 99.9 or 100.1.
steps:
  - Type or paste one line per slice, such as Rent, 950. Cells from a spreadsheet work too.
  - 'Choose what stands On the slices: percentages, values, or the names around the pie.'
  - Click the colored squares under the picture to change a color.
  - Turn on Donut with the total if the sum matters, then download the picture as PNG or SVG.
examples:
  - title: A monthly budget
    input: |
      Expense,Amount
      Rent,950
      Food,420
      Transport,160
      Insurance,135
      Phone and internet,60
      Everything else,275
    settings:
      donut: true
    note: Donut with the total is on. The slices start at the top with the largest one.
  - title: Answers from a survey
    input: |
      answer
      Bike
      Bus
      Bike
      On foot
      Car
      Bike
      Bus
      On foot
      Bike
      Car
    settings:
      sliceLabels: names
      title: How do you get to work?
    note: There is no column of numbers here, so equal answers are counted. On the slices is set to Names outside.
options:
  - name: Title
    description: Stands above the pie. Empty leaves it out.
  - name: On the slices
    description: Percentages, values, names with percentages around the pie, or nothing. With the names outside there is no list beside the pie.
  - name: Order
    description: Largest first is easiest to read. As in the data suits answers with their own order, such as "never" to "always".
  - name: Same label twice
    description: Lines with the same name are added up. Choose Count rows to count them.
  - name: Shape and Background
    description: 800 × 600, 960 × 540 or 720 × 720 pixels before enlarging. Transparent fits on a colored slide.
  - name: First row
    description: Set to Data if your first line is a slice and not a heading.
  - name: Sheet of an Excel file
    description: Name or number of the sheet, if it is not the first.
  - name: Donut with the total
    description: Cuts a hole into the pie and writes the sum into it.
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
  - code: CHART_NEGATIVE_SLICES
    description: Warning. Counts the negative values, which cannot be slices.
  - code: CHART_SMALL_SLICES
    description: 'Info. More than eight slices: the smallest were joined.'
faq:
  - question: How many slices are too many?
    answer: More than five or six are hard to compare. From nine slices on, this tool keeps the seven largest and joins the others as "Other". The table below the picture still lists every line.
  - question: My numbers are already percentages. Is that fine?
    answer: Yes, enter them with or without the percent sign. If they do not add up to 100, the slices still fill the whole circle, so check the sum first.
  - question: Why is there no 3D pie?
    answer: Tilting a pie makes the slices in front look larger than they are. A flat one shows the true sizes.
  - question: Can I pull one slice out?
    answer: No. Give that slice a strong color and make the others gray, which draws the eye just as well.
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## When a bar graph is the better choice

Our eyes compare lengths far better than angles. With slices of 24% and 26%, nobody can tell from the picture which is larger. The [Bar Graph Maker](/bar-graph-maker) takes the same data, so it costs nothing to look at both.

A pie also needs parts of one whole. Answers where people could tick several boxes add up to more than 100%, and the slices would then be wrong.

## Pie chart troubleshooting

**A slice is missing.** Its value is zero, negative or not a number. A message above the picture says how many were left out.

**A slice has no percentage on it.** It is too thin for the text. The list beside the pie has the number.

**The wrong numbers are shown.** If your table has several columns of numbers, choose one under Values below the picture.

**"Other" appears although I need every slice.** Sort your list and join small lines yourself, under a name that says more than "Other".

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `20 MiB` |
| Updates as you type | Up to `1 MiB` |
| Slices | `8`, including "Other" |
| Lines in the list | `100,000` |

Your list stays in this browser tab. Budgets and survey answers are not uploaded, and the names of the slices are not stored.
