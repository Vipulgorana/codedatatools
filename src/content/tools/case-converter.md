---
headings:
  definition: Which case styles can you convert between?
  steps: How to change the case of text
  examples: Names before and after
  options: Case styles
showExampleSizes: false
definition: |-
  Renaming a list of database columns into JavaScript properties by hand is slow and easy to get wrong. Case Converter rewrites each line in the style you choose.

  It splits words at spaces, punctuation, changes from small to capital letters and digits. UPPERCASE, lowercase, Title Case and Sentence case are for ordinary text.
steps:
  - Paste names or text into Input text, or upload a file.
  - Pick a style under Case style. camelCase is selected first.
  - Select Convert Case, or press Ctrl+Enter (⌘+Enter on a Mac).
  - Check acronyms and names with digits, then copy the result.
examples:
  - title: Mixed identifiers to camelCase
    input: |
      HTTPServer v2API_config
      user_profile_url
    note: 'Each line becomes one name. HTTP is recognized as a word of its own before Server, and the digit is split from the letters.'
  - title: A phrase
    input: 'max retry count'
    note: 'The first word is lowercased and the others start with a capital.'
options:
  - name: Case style
    description: UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case or CONSTANT_CASE.
  - name: Small words lowercase
    description: 'Changes Title Case only. Keeps a, an, and, as, at, but, by, for, in, nor, of, on, or, per, the, to, via and vs in small letters, except as the first or last word of a title.'
errorReference:
  - code: CASE_EMPTY_INPUT
    description: 'Enter or paste text to convert.'
  - code: INPUT_TOO_LARGE
    description: 'Input exceeds the 10 MiB Case Converter limit.'
faq:
  - question: Does Title Case follow a style guide?
    answer: 'Not by itself. It capitalizes each word, so you get The Lord Of The Rings. Turn on Small words lowercase for The Lord of the Rings. Style guides differ on longer words such as from and with, which keep their capital here.'
  - question: What happens to names like iOS or SHA256?
    answer: 'The split rules treat the changes as word boundaries, so snake_case gives i_os and sha_256. Fix brand names and algorithm names afterwards.'
  - question: Are Turkish letters handled?
    answer: 'Case is changed without a language setting, so i becomes I. That keeps code identifiers predictable, but it is not correct Turkish.'
  - question: Is the line order kept?
    answer: 'Yes. A list of twenty names gives twenty lines in the same order.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Dots, apostrophes and digits

In the five programming styles, a dot separates words and an apostrophe is dropped. In snake_case, `user.email` becomes `user_email`, and `it's` becomes `its`.

A name that starts with a digit keeps it: `2nd try` becomes `2_nd_try`. Most languages do not allow that as a variable name, so add a letter or an underscore in front.

Which style is usual where: camelCase for JavaScript variables, PascalCase for class names, snake_case for Python and SQL, kebab-case for URLs and CSS, CONSTANT_CASE for environment variables.

## Case conversion troubleshooting

**Acronyms lost their capitals.** Title Case and Sentence case lowercase the rest of each word, so `HTTPServer` becomes `Httpserver`.

**Punctuation is gone.** The programming styles drop separators and most punctuation. Use one of the four text styles to keep it.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

Text is converted in your browser and is not sent to our servers.
