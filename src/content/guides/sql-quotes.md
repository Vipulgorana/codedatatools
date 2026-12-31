---
title: 'Single quotes, double quotes and backticks in SQL'
description: 'See which quotes PostgreSQL, MySQL, SQL Server and SQLite use for text and for names, and fix errors such as column "London" does not exist.'
topic: code
datePublished: 2026-12-24
dateModified: 2026-12-26
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [sql-formatter, sql-minifier]
---

Put text in single quotes: `'London'`. Double quotes are for names of tables and columns, and most names need no quotes at all. MySQL and SQLite are less strict about this, so a query can work there and fail in PostgreSQL.

```sql
SELECT name FROM customers WHERE city = 'London';  -- text
SELECT name FROM customers WHERE city = "London";  -- a column called London
```

PostgreSQL answers the second line with `column "London" does not exist`.

If your query fails because a quote is never closed, the [SQL Formatter](/sql-formatter) tells you the line and column where it begins.

## Which quote does what

| Database | Text | Names |
| --- | --- | --- |
| PostgreSQL | `'…'` | `"…"` |
| MySQL | `'…'` or `"…"` | `` `…` `` |
| SQL Server | `'…'` | `[…]` or `"…"` |
| SQLite | `'…'` | `"…"`, also `[…]` and `` `…` `` |

Two of these depend on a setting. MySQL reads `"…"` as a name when the SQL mode `ANSI_QUOTES` is on. SQL Server reads it as text when `QUOTED_IDENTIFIER` is off. The default is on.

Single quotes for text work in all four. If you use them everywhere, one source of trouble is gone when you change databases.

## An apostrophe inside the text

Write it twice:

```sql
SELECT id FROM customers WHERE name = 'O''Brien';
```

A backslash, as in `'O\'Brien'`, works in MySQL. PostgreSQL ends the text at that quote and reports a syntax error, unless the text starts with `E`, as in `E'O\'Brien'`.

In a program, do not build the query out of pieces of text. Pass the value as a parameter, and the driver takes care of every quote. This also keeps out SQL injection, where someone types a quote on purpose to change your query.

## When a name needs quotes

- **It contains a space or another special character**, such as `Order Date`.
- **It is a reserved word**, such as `order` or `group`.
- **It has capital letters, in PostgreSQL.** Without quotes, PostgreSQL turns names into lower case.

The last one surprises many people. If a table was created as `"Orders"`, this fails:

```sql
SELECT * FROM Orders;
-- relation "orders" does not exist
```

You then have to write `"Orders"` in every query. Lower case with underscores, such as `order_items`, avoids that from the start.

## The mistake that SQLite hides

SQLite treats a name in double quotes as text if no such column exists. A typing mistake then gives no error:

```sql
SELECT name FROM customers WHERE "citty" = 'London';
```

This compares the word citty with the word London. They are never equal, so the result is always empty. The SQLite project calls this a misfeature and keeps it only so that old programs still run.

## Curly quotes from a document

Word processors and chat programs change `'` into `‘` and `’`. To a database these are ordinary characters and not quotes. If a copied query fails at a place that looks right, delete the quotes and type them again.

## Finding the problem in a long query

Choose your database under Dialect in the [SQL Formatter](/sql-formatter). It reports text that never ends, with the line and column where it begins. That is often one apostrophe too many further up. It does not know your tables, so it cannot tell you that `"London"` should have been text.

The dialect matters for the [SQL Minifier](/sql-minifier) as well. `'O\'Brien'` is complete for MySQL and unfinished for the others.

## References

- [PostgreSQL: Lexical structure](https://www.postgresql.org/docs/current/sql-syntax-lexical.html)
- [MySQL: Schema object names](https://dev.mysql.com/doc/refman/8.4/en/identifiers.html)
- [Microsoft: SET QUOTED_IDENTIFIER](https://learn.microsoft.com/en-us/sql/t-sql/statements/set-quoted-identifier-transact-sql)
- [SQLite: Quirks, caveats and gotchas](https://www.sqlite.org/quirks.html)
