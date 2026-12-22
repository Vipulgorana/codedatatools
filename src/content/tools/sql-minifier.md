---
definition: Minify SQL queries online locally in your browser without executing SQL or connecting to a database. SQL Minifier removes redundant whitespace and optional ordinary comments across Standard SQL, PostgreSQL, and MySQL while preserving string literals, quoted identifiers, dollar-quoting, placeholders, optimizer hints (/*+ ... */), MySQL executable comments (/*!... */), and statement boundaries.
steps:
  - Paste formatted SQL into Input SQL, drop or upload a .sql file, or click Sample.
  - Choose Standard SQL, PostgreSQL, or MySQL from Dialect, and decide whether to keep Remove comments checked (optimizer hints and MySQL executable comments are always kept).
  - Click Minify SQL or press Ctrl/⌘+Enter.
  - Review input vs. output byte reduction in the status bar, then Copy or Download.
examples:
  - title: Compact multi-line SQL while preserving literals and optimizer hints
    input: "-- query comment removed\nSELECT /*+ INDEX(u idx_email) */\n  u.id,\n  '  keep   spaces  ' AS label\nFROM users u\nWHERE u.tenant_id = :tenant AND u.active = ?;"
    note: Standard comments strip when Remove comments is checked, while /*+ ... */ optimizer hints, strings, and placeholders stay verbatim.
  - title: Prevent operator pasting and preserve statement separators
    input: "SELECT 1 - - 2;\nSELECT 'first' || 'second';"
    note: Spaces between adjacent minus signs or identifiers are preserved so tokens never merge into comments or new operators.
options:
  - name: Dialect (Standard SQL / PostgreSQL / MySQL)
    description: 'Governs string escape syntax, dollar quotes ($tag$...$tag$), backtick identifiers, -- comments (MySQL requires a space after --), # comments, nested block comments, and MySQL /*! ... */ executable comments.'
  - name: Remove comments (keeps optimizer hints)
    description: 'Enabled by default to remove ordinary --, #, and /* ... */ comments while preserving /*+ optimizer hints */ and MySQL /*! ... */ comments. When unchecked, line comments keep a trailing newline so following SQL is never commented out.'
errorReference:
  - code: SQL_EMPTY_INPUT
    description: 'Input contains no SQL statements.'
  - code: SQL_UNTERMINATED_STRING
    description: 'Single-quoted literal missing closing quote.'
  - code: SQL_UNTERMINATED_DOLLAR_QUOTE
    description: 'PostgreSQL dollar-quoted body ($tag$...$tag$) is unclosed.'
  - code: SQL_UNTERMINATED_IDENTIFIER
    description: 'Quoted identifier missing closing quote or backtick.'
  - code: SQL_UNTERMINATED_COMMENT
    description: 'Block comment /* ... */ is unclosed.'
  - code: SQL_UNBALANCED_PARENS
    description: 'Unbalanced "(" or ")" parenthesis.'
  - code: SQL_TOKEN_MISMATCH_INTERNAL
    description: 'Safety guard: minified output failed token parity check; rejected cleanly rather than altering SQL.'
  - code: INPUT_INVALID_UNICODE
    description: 'Unpaired UTF-16 surrogate in input text.'
  - code: INPUT_INVALID_UTF8
    description: 'Uploaded file contains malformed UTF-8 bytes.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB input limit.'
  - code: INPUT_TOO_DEEP
    description: 'Parenthesis nesting exceeds 2,500 levels.'
  - code: INPUT_TOO_COMPLEX
    description: 'Token count exceeds 1,500,000 tokens.'
  - code: OUTPUT_TOO_LARGE
    description: 'Output exceeds the 20 MiB cap.'
  - code: INPUT_BOM_STRIPPED
    description: 'Info notice: leading UTF-8 BOM stripped.'
faq:
  - question: Does SQL Minifier strip optimizer hints or MySQL conditional comments?
    answer: No. Even with Remove comments enabled, /*+ ... */ optimizer hints and MySQL /*!50001 ... */ executable comments are always retained verbatim so query plans and dialect behavior stay intact.
  - question: How does SQL Minifier handle -- line comments if Remove comments is off?
    answer: 'When keeping comments, a single newline is preserved immediately after each -- or # line comment so the next SQL clause is never swallowed into the comment.'
  - question: 'Does SQL Minifier change keyword case or merge statements?'
    answer: 'No. Keywords and identifiers keep the casing you typed, and every semicolon stays in place, so a script with several statements still contains the same statements in the same order.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Compressing long multi-line SQL queries for environment variables, REST/GraphQL payloads, or log inspection without altering literals or hints.
- Safely stripping documentation comments from queries across Standard SQL, PostgreSQL, and MySQL.

## Supported dialects and lexical boundaries

- Supports Standard SQL, PostgreSQL (dollar quotes `$tag$`, `E'...'`, nested `/* ... */`), and MySQL (backticks, `#` comments, backslash escapes, `/*!... */`). Never executes SQL or connects to a database.

## Common errors and troubleshooting

- **Unterminated string or comment (`SQL_UNTERMINATED_STRING`, `SQL_UNTERMINATED_COMMENT`):** Check that the selected dialect matches the script, because escape and comment rules differ between dialects.
- **A `#` comment was not removed:** `#` starts a comment only in the MySQL dialect. In the other dialects it is treated as an operator character.

## Limits and resource protection

- Runs locally in browser memory (`10 MiB` input limit, Web Worker above `128 KiB`, `2,500` paren depth, `1,500,000` tokens, `20 MiB` output cap, `30 s` timeout).
