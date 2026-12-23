---
heading: Which SQL tool do you need?
---

| You have | Use |
| --- | --- |
| A long query from a log, an ORM or a colleague | [SQL Formatter](/sql-formatter) puts each clause on its own line |
| A readable query that must fit in a config value or a shell command | [SQL Minifier](/sql-minifier) joins it into one line |
| A query that has to go into a JSON file | SQL Minifier first, then [JSON Escape](/json-escape) for the quotes |

## Pick the dialect first

Both tools ask for a dialect: standard SQL, PostgreSQL, MySQL or SQL Server. It decides what counts as a comment, a string or a name, and the databases disagree about that:

- `#` starts a comment in MySQL. In SQL Server it begins the name of a temporary table, such as `#orders`.
- `$$` starts a string in PostgreSQL, usually the body of a function.
- `[Order Date]` is a column name in SQL Server.

If the result looks wrong, check this setting before anything else.

## What these tools do not check

They work on the text and never connect to a database. A missing quote or parenthesis is reported. A misspelled keyword or an unknown column is not, because only your database knows the full grammar and your tables.
