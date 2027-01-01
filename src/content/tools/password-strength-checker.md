---
headings:
  definition: "What the estimate means"
  steps: "Check a password"
  examples: "Two passwords"
  options: "Settings"
showExampleSizes: false
definition: "The tool estimates how many guesses a password would take, from its length and the kinds of characters in it. It lowers the estimate for patterns it can see, such as common words, keyboard rows and years.\n\nThe check runs on your device. Even so, the safest habit is to test a password of the same shape instead of the one you use."
steps:
  - "Type a password."
  - "Read the strength and what weakens it."
  - "Change it, or make a new one with the Password Generator."
examples:
  - title: "A famous weak one"
    input: "P@ssw0rd"
    note: "Swapping letters for signs does not help."
  - title: "A long random one"
    input: "vT9#qLm2!xZp7&Ke"
    note: "Length and chance are what count. Do not use a password shown on a web page."
errorReference:
  - code: STRENGTH_EMPTY_INPUT
    description: "There is no password."
  - code: STRENGTH_TOO_LONG
    description: "The password is longer than 256 characters."
faq:
  - question: "Is my password sent anywhere?"
    answer: "No. It is checked in the page and is not stored. This page loads no analytics."
  - question: "Is a strong rating a promise?"
    answer: "No. A password that leaked before is unsafe however long it is, and this tool has only a short list of common words."
  - question: "How is the guessing time worked out?"
    answer: "It assumes 10 billion guesses a second against a stolen fast hash. Slow password hashes make guessing take far longer."
relatedGuideIds: [password-length]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Length and variety in numbers

Time to try every possibility at 10 billion guesses a second, for passwords chosen at random:

| Characters used | 8 long | 12 long | 16 long |
| --- | --- | --- | --- |
| Small letters | 21 seconds | 110 days | about 138,000 years |
| Letters and digits | 6 hours | about 10,000 years | far longer |

These figures hold only for random passwords. A name followed by a year is found long before every possibility has been tried.

## What helps most

Use a different password for every site and keep them in a password manager. Where a site offers two-step sign-in or passkeys, turn it on, because a stolen password alone is then not enough.

## Strength troubleshooting

**A passphrase is rated by letters.** Real attackers may guess whole words, so a phrase of dictionary words is weaker than the number suggests.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The password is read in your browser only.
