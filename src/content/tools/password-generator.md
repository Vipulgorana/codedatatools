---
headings:
  definition: What makes a generated password strong?
  steps: How to generate a password
  examples: Settings and sample results
  options: Length, characters and words
showExampleSizes: false
definition: |-
  Strength comes from length and from choosing each character at random. Password Generator draws from your browser's cryptographic random source and gives each character in the set the same chance.

  It also shows the estimated entropy in bits, so you can see what a longer password or a larger set adds.
steps:
  - Choose Characters for a password, or Words for a passphrase.
  - Set the length and how many you want.
  - For a password, choose uppercase, lowercase, digits and symbols.
  - Select New passwords to draw new ones.
  - Copy one into your password manager straight away.
examples:
  - title: Twenty characters from all four sets
    input: 'length=20 count=2 uppercase=true lowercase=true digits=true symbols=true'
    shown: 'Length 20, two passwords, all four character sets on'
    note: 'These are samples built with this page. Never use a password that has been published anywhere.'
  - title: Easy to type from paper
    input: 'length=16 count=2 excludeAmbiguous=true'
    shown: 'Length 16, two passwords, look-alike characters left out'
    note: 'Look-alike characters such as 0 and O or l and 1 are left out.'
options:
  - name: Length and count
    description: 8 to 128 characters, and 1 to 1,000 passwords at a time.
  - name: Character types
    description: Uppercase, lowercase, digits and symbols. Use every type puts at least one of every selected type in each password.
  - name: Exclude ambiguous
    description: Removes 0, O, o, 1, l, I and |.
  - name: Words
    description: 3 to 12 random words with a hyphen, space, dot or underscore between them. You can add capital first letters and one digit.
errorReference:
  - code: EMPTY_CHARSET
    description: 'All four kinds of characters are switched off.'
  - code: PASSWORD_INVALID_LENGTH
    description: 'The length is not a whole number from 8 to 128.'
  - code: PASSWORD_INVALID_COUNT
    description: 'The count is not a whole number from 1 to 1,000.'
  - code: PASSPHRASE_INVALID_WORDS
    description: 'The number of words is not a whole number from 3 to 12.'
faq:
  - question: How long should a password be?
    answer: 'For an account that a password manager fills in, 16 characters or more is comfortable. For something you have to type or remember, choose Words and take six or more.'
  - question: Is it safe to generate a password in a web page?
    answer: 'The values are made on your device and are not sent or stored by this page. Your clipboard, browser extensions and anyone watching the screen are outside its control.'
  - question: What does the entropy figure mean?
    answer: 'It is length multiplied by the base-2 logarithm of the set size. 16 characters from the full set of 88 give about 103 bits. Requiring each type lowers the true figure very slightly.'
  - question: Are old passwords kept anywhere?
    answer: 'No history is saved. If you leave the page before copying one, it is gone.'
relatedGuideIds: [password-length, md5-sha1-sha256, pdf-password-security, bcrypt-72-bytes]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Passphrases

A passphrase such as `acid-robin-swift` is easier to type and to remember than a mix of symbols. Each word is drawn at random from a list of 7,776 and adds about 12.9 bits, so six words give about 77 bits. Swapping in a word you like better makes it weaker, because the choice is no longer random.

The words come from the [EFF large word list](https://www.eff.org/dice) by the Electronic Frontier Foundation, used under [CC BY 3.0 US](https://creativecommons.org/licenses/by/3.0/us/) without the dice numbers.

## Using a new password

Use a different one for every account and let a password manager remember it. Turn on two-factor sign-in where you can, because a strong password does not help if it is phished.

For test data and identifiers rather than passwords, the [Random String Generator](/random-string-generator) offers hex and URL-safe sets.

## Password troubleshooting

**The site rejects the password.** Some sites allow only certain symbols. Turn **Symbols** off and add a few characters of length.

**Nothing is generated.** At least one character type has to be selected.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Lengths run from `8` to `128` characters and batches from `1` to `1,000`. Generation uses `crypto.getRandomValues()` in your browser. The page does not put passwords in browser storage, cookies or the address bar, and does not send them to our servers.
