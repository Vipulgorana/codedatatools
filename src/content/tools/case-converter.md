---
headings:
  definition: Which case styles can you convert between?
  steps: How to change the case of text
  examples: Names before and after
  options: Case styles
showExampleSizes: false
definition: |-
  Five styles are for code: camelCase, PascalCase, snake_case, kebab-case and CONSTANT_CASE. The other four, UPPERCASE, lowercase, Title Case and Sentence case, are for ordinary text.

  Paste one name or a whole list of database columns. Each line is converted separately, and words are split at spaces, punctuation, digits and wherever a lowercase letter meets an uppercase one.
steps:
  - Paste names or text into Input text, or upload a file.
  - Pick a style under Case style. camelCase is selected first.
  - Every name changes at once. For text above 512 KiB, select Convert case.
  - Check acronyms and names with digits, then copy the result.
examples:
  - title: Mixed identifiers to camelCase
    input: |
      HTTPServer v2API_config
      user_profile_url
    note: 'Each line becomes one name. HTTP is recognized as a word of its own before Server, and the digit is split from the letters.'
  - title: A phrase
    input: 'max retry count'
    note: 'camelCase starts lowercase, and every word after the first gets a capital.'
options:
  - name: Case style
    description: UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case or CONSTANT_CASE.
  - name: Small words lowercase
    description: 'Changes Title Case only. Keeps a, an, and, as, at, but, by, for, in, nor, of, on, or, per, the, to, via and vs in lowercase, except as the first or last word of a title.'
errorReference:
  - code: CASE_EMPTY_INPUT
    description: 'Enter or paste text to convert.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 10 MiB.'
faq:
  - question: Does Title Case follow a style guide?
    answer: 'Not by itself. It capitalizes each word, so you get The Lord Of The Rings. Turn on Small words lowercase for The Lord of the Rings. Style guides differ on longer words such as from and with, which keep their capital here.'
  - question: What happens to names like iOS or SHA256?
    answer: 'The split rules treat the changes as word boundaries, so snake_case gives i_os and sha_256. Fix brand names and algorithm names afterwards.'
  - question: Are Turkish letters handled?
    answer: No. An i always becomes I, whatever the language. That keeps names in code predictable, but it isn't correct Turkish.
  - question: Is the line order kept?
    answer: 'Yes. A list of twenty names gives twenty lines in the same order.'
relatedGuideIds: [naming-styles]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Dots, apostrophes and digits

The code styles treat a dot as a space between words and drop apostrophes. In snake_case, `user.email` becomes `user_email`, and `it's` becomes `its`.

A name that starts with a digit keeps it: `2nd try` becomes `2_nd_try`. Most languages don't allow that as a variable name, so add a letter or an underscore in front.

Acronyms lose their capitals in Title Case and Sentence case, because the rest of each word is lowercased: `HTTPServer` becomes `Httpserver`. If you need to keep punctuation, use one of the four text styles.

## Which style goes where

| Style | Usual place |
| --- | --- |
| camelCase | JavaScript variables and properties |
| PascalCase | Class and component names |
| snake_case | Python, SQL columns |
| kebab-case | URLs, CSS classes |
| CONSTANT_CASE | Environment variables |

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

The conversion runs in your browser, and your text is not sent to our servers.
