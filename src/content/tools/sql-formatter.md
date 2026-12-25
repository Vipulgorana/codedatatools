---
headings:
  definition: What does a SQL formatter do?
  steps: How to format a SQL query
  examples: Queries before and after
  options: Dialect, indentation and keyword case
showExampleSizes: false
definition: |-
  Queries copied from an application log or written by an ORM are often one long line. SQL Formatter starts SELECT, FROM, JOIN, WHERE and the other clauses on their own lines so you can follow the logic.

  It works on the text only. There is no database connection, so it cannot tell you whether a table exists or the query is valid.
steps:
  - Paste the query into Input SQL, or upload a .sql file.
  - Choose Standard SQL, PostgreSQL, MySQL or SQL Server under Dialect.
  - The formatted query appears on the right. A file above 512 KiB is formatted when you select Format SQL.
  - Copy or download the result.
examples:
  - title: A report query with a join
    input: "select c.name, count(*) as orders from customers c left join orders o on o.customer_id = c.id and o.status <> 'void' where c.country in ('IN','SE') group by c.name order by 2 desc limit 10;"
    note: 'Keywords become upper case and each condition of the join gets its own line. The strings in quotes are copied exactly.'
  - title: A hint and a parameter
    input: "SELECT /*+ INDEX(o idx_cust) */ o.id, o.amount FROM orders o WHERE o.status = 'open' AND o.region = ?;"
    note: 'The optimizer hint stays as a comment in place, and the question mark for the bound value is not changed.'
options:
  - name: Dialect
    description: Decides how names, quotes and comments are read. Pick the database that will run the query.
  - name: Indentation
    description: 2 spaces (default), 4 spaces or a tab.
  - name: Keywords
    description: UPPERCASE, lowercase or Preserve case. Table names, column names and strings keep their case.
errorReference:
  - code: SQL_EMPTY_INPUT
    description: 'There is nothing here except spaces or line breaks.'
  - code: SQL_UNTERMINATED_STRING
    description: 'A string has no closing quote.'
  - code: SQL_UNTERMINATED_DOLLAR_QUOTE
    description: 'A PostgreSQL string that starts with $tag$ has no second $tag$.'
  - code: SQL_UNTERMINATED_IDENTIFIER
    description: 'A quoted name has no closing quote, backtick or square bracket.'
  - code: SQL_UNTERMINATED_COMMENT
    description: 'A comment starts with /* and never ends. PostgreSQL and SQL Server allow a comment inside a comment, and each needs its own end.'
  - code: SQL_UNBALANCED_PARENS
    description: 'A round bracket has no partner.'
  - code: SQL_TOKEN_MISMATCH_INTERNAL
    description: 'The formatted query did not contain the same parts as yours, so it was thrown away. This is a fault in the tool. Please report it.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character, often because it was cut in the middle of an emoji.'
  - code: INPUT_INVALID_UTF8
    description: 'The file is not UTF-8 text. Save it as UTF-8 and upload it again.'
  - code: INPUT_TOO_LARGE
    description: 'The query is larger than 10 MiB.'
  - code: INPUT_TOO_DEEP
    description: 'Parentheses are nested more than 2,500 levels deep.'
  - code: INPUT_TOO_COMPLEX
    description: 'The input has more than 1,500,000 words, numbers and signs.'
  - code: OUTPUT_TOO_LARGE
    description: 'The result would be larger than 20 MiB.'
  - code: INPUT_BOM_STRIPPED
    description: 'Info. An invisible byte order mark was removed from the start.'
faq:
  - question: Does it check my SQL?
    answer: 'Only that quotes, comments and parentheses are closed. A misspelled word such as selec passes through unchanged. Your database reports grammar errors.'
  - question: Can I format T-SQL stored procedures?
    answer: 'Yes. Choose SQL Server. Statements start on their own lines even without semicolons, and the code between BEGIN and END is indented. The single statement after an IF without BEGIN is not indented.'
  - question: Are Oracle queries supported?
    answer: 'Not as a dialect. The q quoting of Oracle is not recognized, so check the result carefully or use a tool made for Oracle.'
  - question: Is it safe for PostgreSQL function bodies?
    answer: 'Choose PostgreSQL. It treats text between $$ marks as a string and leaves it alone. Under the other dialects the spacing inside can change.'
  - question: Can it change what my query does?
    answer: 'It changes white space and, if you choose, keyword case. With the wrong dialect, a string or comment can be read differently, so select the right one.'
relatedGuideIds: [sql-quotes]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Reading the layout

The formatter follows clause keywords, not the full grammar. Every `AND` and `OR` outside `BETWEEN` starts a line, also inside parentheses or a `CASE` expression, where you might keep a short condition together. The query means the same, and you can join such lines by hand.

## Formatting SQL Server scripts

Select **SQL Server** for T-SQL. Names in square brackets, `#temp` tables and `@variables` then stay in one piece, and `GO` keeps a line to itself:

<pre tabindex="0"><code>select top (10) o.id, o.[Order Date] from dbo.Orders o with (nolock) where o.total&gt;@min
go</code></pre>

becomes

<pre tabindex="0"><code>SELECT TOP (10) o.id, o.[Order Date]
FROM dbo.Orders o WITH (nolock)
WHERE o.total &gt; @min
GO</code></pre>

Only reserved T-SQL keywords change case. Words such as `nolock` and `nocount` stay as you typed them, because a database can treat `Offset` and `offset` as different column names.

Under another dialect, `GO` can end up on the same line as the query before it. SQL Server then reads it as a column alias or reports an error. sqlcmd commands such as `:setvar` are not supported, so remove those lines first.

To put a formatted query back on one line, use the [SQL Minifier](/sql-minifier).

## Formatting troubleshooting

**"This string has no closing quote."** In standard SQL a quote inside a string is doubled, as in `'it''s'`. If your script uses `\'`, choose MySQL.

**A round bracket is never closed.** The column shown is the opening parenthesis without a partner.

**Comments or strings look broken.** The dialect does not match the script. `#` comments and backtick names belong to MySQL, square brackets to SQL Server.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Parenthesis depth | `2,500` |
| Generated SQL | `20 MiB` |

The query is formatted in your browser and is not sent to our servers or to any database. Queries can contain real customer values, so replace them before you paste a result into a ticket.
