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
  - Choose Standard SQL, PostgreSQL or MySQL under Dialect.
  - Select Format SQL, or press Ctrl+Enter (⌘+Enter on a Mac).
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
    description: Decides how quotes, comments and dollar-quoted text are read. Pick the database that will run the query.
  - name: Indentation
    description: 2 spaces (default), 4 spaces or a tab.
  - name: Keywords
    description: UPPERCASE, lowercase or Preserve case. Table names, column names and strings keep their case.
errorReference:
  - code: SQL_EMPTY_INPUT
    description: 'Input is empty or contains whitespace only.'
  - code: SQL_UNTERMINATED_STRING
    description: 'Single-quoted string literal is missing a closing quote.'
  - code: SQL_UNTERMINATED_DOLLAR_QUOTE
    description: 'PostgreSQL dollar-quoted literal ($tag$...$tag$) has no closing tag.'
  - code: SQL_UNTERMINATED_IDENTIFIER
    description: 'Quoted identifier ("..." or `...`) is missing its closing delimiter.'
  - code: SQL_UNTERMINATED_COMMENT
    description: 'Block comment /* ... */ is missing closing */ (PostgreSQL supports nested /* ... */).'
  - code: SQL_UNBALANCED_PARENS
    description: 'Unmatched "(" or ")" parenthesis detected.'
  - code: SQL_TOKEN_MISMATCH_INTERNAL
    description: 'Safety guard: output failed token-preservation verification; input stays untouched instead of corrupting SQL.'
  - code: INPUT_INVALID_UNICODE
    description: 'Input text contains an unpaired UTF-16 surrogate.'
  - code: INPUT_INVALID_UTF8
    description: 'Uploaded file contains invalid UTF-8 bytes.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the application-enforced 10 MiB limit.'
  - code: INPUT_TOO_DEEP
    description: 'Parenthesis nesting exceeds 2,500 levels.'
  - code: INPUT_TOO_COMPLEX
    description: 'Token count exceeds 1,500,000 tokens.'
  - code: OUTPUT_TOO_LARGE
    description: 'Formatted SQL exceeds the 20 MiB output cap.'
  - code: INPUT_BOM_STRIPPED
    description: 'Info notice: leading UTF-8 BOM stripped.'
faq:
  - question: Does it check my SQL?
    answer: 'Only that quotes, comments and parentheses are closed. A misspelled word such as selec passes through unchanged. Your database reports grammar errors.'
  - question: Are SQL Server or Oracle queries supported?
    answer: 'Not as dialects. Square-bracket names from SQL Server and the q quoting of Oracle are not recognized, so check the result carefully or format with a tool made for that database.'
  - question: Is it safe for PostgreSQL function bodies?
    answer: 'Choose PostgreSQL. It treats text between $$ marks as a string and leaves it alone. Under the other dialects the spacing inside can change.'
  - question: Can it change what my query does?
    answer: 'It changes white space and, if you choose, keyword case. With the wrong dialect, a string or comment can be read differently, so select the right one.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Reading the layout

The formatter follows clause keywords, not the full grammar. You may see `BETWEEN 1 AND 2` broken at `AND`, or a space missing before an operator that follows a closing parenthesis, as in `count(*)> 2`. The query means the same, and you can adjust such lines by hand.

To put a formatted query back on one line, use the [SQL Minifier](/sql-minifier).

## Formatting troubleshooting

**"Unterminated single-quoted string literal."** In standard SQL a quote inside a string is doubled, as in `'it''s'`. If your script uses `\'`, choose MySQL.

**Unclosed parenthesis.** The column shown is the opening parenthesis without a partner.

**Comments or strings look broken.** The dialect does not match the script. `#` comments and backtick names belong to MySQL.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |
| Parenthesis depth | `2,500` |
| Generated SQL | `20 MiB` |

The query is formatted in your browser and is not sent to our servers or to any database. Queries can contain real customer values, so replace them before you paste a result into a ticket.
