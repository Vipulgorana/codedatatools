---
definition: Format SQL online locally in your browser without connecting to or executing queries on any database. SQL Formatter uses dialect-aware lexical tokenization for Standard SQL, PostgreSQL, and MySQL—indenting query clauses while guaranteeing verbatim preservation of string literals, quoted identifiers, dollar-quoted strings, placeholders, optimizer hints, and statement boundaries.
steps:
  - Paste SQL into Input SQL, drop or upload a .sql file, or click Sample.
  - Choose Standard SQL, PostgreSQL, or MySQL from the Dialect selector (and optionally adjust Indentation or Keyword casing inside Options).
  - Click Format SQL or press Ctrl/⌘+Enter.
  - Copy or Download the formatted SQL without changing literals, bindings, or statement order.
examples:
  - title: Format a compact multi-clause query with placeholders
    input: "select u.id, 'select ''raw'' sql' as note, :tenant_id from users u join orders o on u.id = o.user_id where o.total >= 100 order by o.created_at desc;"
    note: Clause keywords format cleanly while quoted literals and :tenant_id placeholders remain exact.
  - title: Preserve dialect comments and optimizer hints
    input: "SELECT /*+ INDEX(o idx_cust) */ o.id, o.amount FROM orders o WHERE o.status = 'open' AND o.flag = ?;"
    note: Optimizer hints stay intact and never execute against a database.
options:
  - name: Dialect (Standard SQL / PostgreSQL / MySQL)
    description: 'Controls lexical rules for escapes and comments—for example PostgreSQL $tag$...$tag$ dollar-quoting, E''...'' escapes, and nested block comments, vs. MySQL backticks, # comments, backslash escapes, and /*!50001 ... */ executable comments.'
  - name: Indentation (2 spaces / 4 spaces / Tab)
    description: Sets subquery parenthesis and clause indentation depth.
  - name: Keywords (UPPERCASE / lowercase / Preserve case)
    description: Applies case formatting to unquoted SQL clause keywords only; quoted identifiers ("Order", `user`) and literals are never changed.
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
  - question: Which SQL dialects are supported, and does SQL Formatter validate SQL syntax?
    answer: Supported dialects are Standard SQL, PostgreSQL, and MySQL. Formatting checks lexical boundaries (quotes, comments, balanced parentheses) and guarantees zero non-whitespace tokens are lost, but it is a formatter—not a full query parser, database engine, or schema validator. Queries never execute or connect to any database.
  - question: Are strings, dollar quotes, optimizer hints, and bind placeholders safe?
    answer: Yes, when the matching dialect is selected. Single-quoted literals, PostgreSQL $tag$...$tag$ blocks, MySQL /*!50001 ... */ executable comments, optimizer hints (/*+ ... */), and bind placeholders (?, $1, :name, @var) stay verbatim.
  - question: 'Which dialect should I choose for PostgreSQL functions with $$ bodies?'
    answer: 'Choose PostgreSQL. Only the PostgreSQL dialect treats $$...$$ and $tag$...$tag$ as quoted text. Under Standard SQL or MySQL those delimiters are ordinary tokens, so spacing inside the function body can change.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Making compact migration scripts, BI queries, and ORM-generated SQL readable during code reviews.
- Inspecting multi-statement SQL scripts containing PostgreSQL dollar quotes or MySQL optimizer hints safely offline.

## Dialect boundaries and formatting scope

- **Supported dialects:** Standard SQL, PostgreSQL, and MySQL only. T-SQL `[bracket]` identifiers or Oracle `q'[...]'` alternative quoting are outside v1 dialect scope.
- **Formatting vs. validation:** Formatting never executes SQL or checks table/column schemas; invalid quotes, comments, or unbalanced parentheses stop cleanly with 1-based line and column positions.

## Common errors and troubleshooting

- **Unterminated string (`SQL_UNTERMINATED_STRING`):** Double the quote inside a literal (`'it''s'`). Backslash escapes such as `\'` are recognised only in the MySQL dialect and in PostgreSQL `E'...'` strings.
- **Unbalanced parentheses (`SQL_UNBALANCED_PARENS`):** The position points to the parenthesis that has no partner.
- **A misspelled keyword is accepted:** The formatter checks quotes, comments and parentheses, not SQL grammar, so `selec` passes through unchanged.

## Limits and resource protection

- Runs locally in browser memory (`10 MiB` hard input limit, Web Worker above `128 KiB`, `2,500` parenthesis depth, `1,500,000` tokens, `20 MiB` output cap, `30 s` timeout).
