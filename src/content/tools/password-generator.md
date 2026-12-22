---
definition: Generate strong, unbiased passwords locally in your browser using crypto.getRandomValues() and rejection sampling. Customize password length (8 to 128 characters), character classes, ambiguous-character exclusion, minimum class guarantees, and batch size while viewing computed pool entropy—without ever storing or transmitting generated secrets.
steps:
  - Adjust Length (8–128 characters) and batch Count (1–1,000).
  - Select which character classes to include and whether to exclude visually ambiguous characters (0, O, o, 1, l, I, |).
  - Click Regenerate Passwords to draw a fresh batch with Web Crypto.
  - Copy individual passwords or use Copy all / Download cleanly on trusted devices.
examples:
  - title: 20-character mixed-class password batch
    input: 'length=20 count=2 uppercase=true lowercase=true digits=true symbols=true'
    note: Draws characters uniformly via rejection sampling and shuffles guaranteed class picks using Fisher-Yates.
  - title: Ambiguous characters excluded for manual typing
    input: 'length=16 count=2 excludeAmbiguous=true'
    note: Excludes 0, O, o, 1, l, I, and | while maintaining class variety.
options:
  - name: Length (8–128) & Count (1–1,000)
    description: Controls character length per password and how many passwords are generated per batch.
  - name: Character classes & Require each class
    description: Enable uppercase, lowercase, digits, or symbols. When Require each class is enabled, every password includes at least one draw from each enabled class shuffled via Fisher-Yates.
  - name: Exclude ambiguous characters
    description: Removes visually similar characters (0, O, o, 1, l, I, |) for easier manual entry.
errorReference:
  - code: EMPTY_CHARSET
    description: 'Enable at least one character class before generating passwords.'
  - code: PASSWORD_INVALID_LENGTH
    description: 'Length must be an integer between 8 and 128.'
  - code: PASSWORD_INVALID_COUNT
    description: 'Count must be an integer between 1 and 1,000.'
faq:
  - question: Why does Password Generator use rejection sampling instead of remainder (%)?
    answer: Plain modulo arithmetic (randomUint32 % poolSize) favors lower indices whenever 2^32 is not evenly divisible by poolSize. Rejection sampling discards values in the partial tail interval >= 2^32 - (2^32 % poolSize) so every character in the pool has strictly equal probability.
  - question: How is password entropy calculated?
    answer: Displayed pool entropy uses the uniform draw formula length × log2(poolSize) bits (for example, 16 characters drawn from the full 88-character pool gives about 103.4 bits). When Require each class is checked, guaranteed class slots narrow the search space slightly while still ensuring mixed-class coverage.
  - question: Does this tool save password history or settings?
    answer: No. Unlike text workspaces, Password Generator uses zero browser storage (localStorage or sessionStorage) and never executes Math.random(). Never generate long-term credentials on shared or untrusted computers.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Generating high-entropy passwords offline for accounts, databases, or staging credentials.
- Creating readable access codes with ambiguous glyphs excluded.

## Common errors and troubleshooting

- **No characters available (`EMPTY_CHARSET`):** Select at least one of the uppercase, lowercase, digits or symbols classes.
- **A site rejects the password:** Turn off **Symbols** if the site limits special characters, and increase **Length** to make up for the smaller pool.

## Limits and resource protection

- Runs purely via `crypto.getRandomValues()` in browser memory (`8–128` length, `1–1,000` passwords per batch). Zero storage, logging, or network transmission.
