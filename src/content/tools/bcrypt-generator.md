---
headings:
  definition: 'A slow hash on purpose'
  steps: 'Hash or check a password'
  examples: 'Two calculations'
  options: 'Cost and prefix'
showExampleSizes: false
definition: |-
  bcrypt turns a password into a text of 60 characters that can't be turned back. It is slow on purpose. You don't notice a quarter of a second at a login, but somebody who tries billions of passwords from a stolen database does.

  The hash contains everything needed to check a password later: the version, the cost, the salt and the result.
steps:
  - 'Type a password and choose a cost.'
  - 'Select Make hash. Higher costs take a while, and you can cancel.'
  - 'To test an existing hash, use the second form: password, hash, Check password.'
examples:
  - title: 'A hash with cost 10'
    shown: |-
      Password: tide-Table-19
      Cost: 10
    input: 'password=tide-Table-19 cost=10 salt=Q7vEr0xk1n0sYc2mZb8dLe'
    note: 'The same password gives a different hash every time, because the page picks a new salt. Here the salt is fixed so that the example stays the same.'
  - title: 'Checking a password'
    shown: |-
      Password: tide-table-19
      Hash: $2b$10$Q7vEr0xk1n0sYc2mZb8dLeeiI/fkWaY7T6G95BMnUA5SPL5VeXcLK
    input: 'password=tide-table-19 hash=$2b$10$Q7vEr0xk1n0sYc2mZb8dLeeiI/fkWaY7T6G95BMnUA5SPL5VeXcLK'
    note: 'The small t is enough. bcrypt doesn''t tell you how close you were.'
options:
  - name: 'Cost'
    description: 'From 4 to 15. Each step doubles the work: 12 takes four times as long as 10.'
  - name: 'Prefix'
    description: '$2b$, $2y$ or $2a$. The rest of the hash is the same.'
errorReference:
  - code: BCRYPT_EMPTY_PASSWORD
    description: 'There is no password to hash.'
  - code: BCRYPT_INVALID_HASH
    description: 'The text is not a bcrypt hash. Often a part is missing at the end.'
  - code: BCRYPT_COST
    description: 'The cost is below 4 or above 15.'
  - code: BCRYPT_LONG_PASSWORD
    description: 'Warning. bcrypt ignores everything after 72 bytes.'
  - code: BCRYPT_ZERO_BYTE
    description: 'The password contains a zero byte, which bcrypt cannot handle.'
  - code: BCRYPT_NO_SALT
    description: 'The salt is missing or has the wrong length.'
faq:
  - question: 'Which cost should I use?'
    answer: 'OWASP asks for at least 10. Choose the highest one your server can bear at its busiest time, often 11 or 12. The time shown here is for your device and not for your server.'
  - question: 'Should a new project use bcrypt?'
    answer: 'OWASP recommends Argon2id first and bcrypt for systems that can''t use it. bcrypt with a good cost is still a sound choice, so there is no need to hurry away from it.'
  - question: 'What do $2a$, $2b$ and $2y$ mean?'
    answer: 'They are versions of the same method. $2b$ is the current one, and PHP and Apache write $2y$. For normal passwords the result is identical, so you can swap the prefix if a program insists on one.'
  - question: 'Can a bcrypt hash be decrypted?'
    answer: 'No. The only way is to try passwords. That is quick for 123456 and hopeless for a long random one.'
relatedGuideIds: [bcrypt-72-bytes]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## The parts of a hash

<pre tabindex="0"><code>$2b$12$Q7vEr0xk1n0sYc2mZb8dLe...
 |  |  |
 |  |  salt, 22 characters, then the hash, 31 characters
 |  cost: 2^12 = 4,096 rounds
 version</code></pre>

## bcrypt troubleshooting

**The check fails although the password is right.** Look for a space at the end, or a hash that was cut. It has exactly 60 characters. A database column with 50 characters shortens it without a word.

**A shell or .env file breaks the hash.** Dollar signs start variables there. Put the hash in single quotes. In a Docker Compose file, write every `$` twice.

**Two long passwords match the same hash.** bcrypt reads only 72 bytes. An emoji takes 4 of them or more, and an umlaut takes 2.

**It takes very long.** Cost 15 means 32,768 rounds. Phones need several seconds for that.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The hash is calculated in your browser, in the background so that the page keeps working. The password is not sent and not stored. The salt comes from the browser's secure random numbers. Results were compared with the bcrypt package for Python.
