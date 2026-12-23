---
headings:
  definition: What makes a generated password strong?
  steps: How to generate a password
  examples: Settings and sample results
  options: Length and character options
showExampleSizes: false
definition: |-
  Strength comes from length and from choosing each character at random. Password Generator draws from your browser's cryptographic random source and gives each character in the set the same chance.

  It also shows the estimated entropy in bits, so you can see what a longer password or a larger set adds.
steps:
  - Set the Length and the number of passwords.
  - Choose uppercase, lowercase, digits and symbols.
  - Select Regenerate Passwords to draw new ones.
  - Copy one into your password manager straight away.
examples:
  - title: Twenty characters from all four sets
    input: 'length=20 count=2 uppercase=true lowercase=true digits=true symbols=true'
    note: 'These are samples built with this page. Never use a password that has been published anywhere.'
  - title: Easy to type from paper
    input: 'length=16 count=2 excludeAmbiguous=true'
    note: 'Look-alike characters such as 0 and O or l and 1 are left out.'
options:
  - name: Length and count
    description: 8 to 128 characters, and 1 to 1,000 passwords at a time.
  - name: Character types
    description: Uppercase, lowercase, digits and symbols. Require each class puts at least one of every selected type in each password.
  - name: Exclude ambiguous characters
    description: Removes 0, O, o, 1, l, I and |.
errorReference:
  - code: EMPTY_CHARSET
    description: 'Enable at least one character class before generating passwords.'
  - code: PASSWORD_INVALID_LENGTH
    description: 'Length must be an integer between 8 and 128.'
  - code: PASSWORD_INVALID_COUNT
    description: 'Count must be an integer between 1 and 1,000.'
faq:
  - question: How long should a password be?
    answer: 'For an account that a password manager fills in, 16 characters or more is comfortable. For something you have to type, several random words can be easier than a short mix of symbols.'
  - question: Is it safe to generate a password in a web page?
    answer: 'The values are made on your device and are not sent or stored by this page. Your clipboard, browser extensions and anyone watching the screen are outside its control.'
  - question: What does the entropy figure mean?
    answer: 'It is length multiplied by the base-2 logarithm of the set size. 16 characters from the full set of 88 give about 103 bits. Requiring each type lowers the true figure very slightly.'
  - question: Are old passwords kept anywhere?
    answer: 'No history is saved. If you leave the page before copying one, it is gone.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Using a new password

Use a different one for every account and let a password manager remember it. Turn on two-factor sign-in where you can, because a strong password does not help if it is phished.

For test data and identifiers rather than passwords, the [Random String Generator](/random-string-generator) offers hex and URL-safe sets.

## Password troubleshooting

**The site rejects the password.** Some sites allow only certain symbols. Turn **Symbols** off and add a few characters of length.

**Nothing is generated.** At least one character type has to be selected.

## Limits and data handling<span id="limits-and-resource-protection"></span>

Lengths run from `8` to `128` characters and batches from `1` to `1,000`. Generation uses `crypto.getRandomValues()` in your browser. The page does not put passwords in browser storage, cookies or the address bar, and does not send them to our servers.
