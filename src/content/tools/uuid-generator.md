---
headings:
  definition: What is a UUID?
  steps: How to generate UUIDs in bulk
  examples: Example UUIDs
  options: Version and format settings
definition: |-
  A UUID is a 128-bit identifier that any computer can create without asking a central server. It is normally written as 32 hexadecimal digits in five groups. GUID is the name Microsoft uses for the same thing.

  This generator creates version 4 UUIDs, which are random, and version 7 UUIDs, which start with the current time and therefore sort in the order in which they were created. A new batch appears when the page opens and each time you change a setting.
steps:
  - Choose v4 or v7 under UUID version.
  - Set Count to a number from 1 to 1,000, and choose the letter case and hyphens.
  - Select Regenerate UUIDs for a new batch.
  - To look inside a UUID you already have, paste it under Read a UUID.
  - Copy a single row, use Copy all, or download the list as uuids.txt with one UUID per line.
examples:
  - title: Three random identifiers
    input: 'version=v4 count=3'
    shown: 'UUID version v4, Count 3'
    note: 'The first digit of the third group is always 4, which is the version. The first digit of the fourth group is 8, 9, a or b. The other digits are random.'
  - title: Three time-ordered identifiers
    input: 'version=v7 count=3'
    shown: 'UUID version v7, Count 3'
    note: 'The first 12 digits are the time in milliseconds, so these three begin almost the same. The version digit is 7.'
options:
  - name: 'UUID version: v4 (default) or v7'
    description: 'v4 has 122 random bits and says nothing about when it was made. v7 has a 48-bit timestamp in front, which keeps new database rows close together in an index.'
  - name: Count
    description: How many UUIDs to create at once, from 1 to 1,000. The default is 5.
  - name: Uppercase hex (off by default)
    description: RFC 9562 writes UUIDs in lowercase and tells programs to accept both. Use uppercase only if a system asks for it.
  - name: Include hyphens (on by default)
    description: Turn it off for the 32-character form that some databases and file names use.
errorReference:
  - code: UUID_INVALID_COUNT
    description: 'Count must be an integer between 1 and 1,000.'
faq:
  - question: Should I use UUID v4 or v7 for a database key?
    answer: 'v7 is usually the better choice for a primary key. New values go to the end of the index instead of random places, which means less work on large tables. Use v4 if the creation time must not be visible, for example in a public URL.'
  - question: Can two UUIDs be the same?
    answer: 'It is possible but extremely unlikely. You would need to create about 2.7 quintillion v4 UUIDs before the chance of one repeat reaches 50 percent. A unique constraint in the database is still good practice, because copied rows and bugs are far more common causes.'
  - question: Can I use a UUID as a password or secret token?
    answer: 'It is better not to. A UUID is made to be unique, and it often ends up in logs and URLs. Use the Random String Generator for API keys and the Password Generator for passwords.'
  - question: Does a v7 UUID reveal anything?
    answer: 'Yes, the time at which it was created, to the millisecond. Anyone who sees the ID can read it. The rest is a counter and random bits, and there is no MAC address in it.'
  - question: Are the UUIDs in one v7 batch always in order?
    answer: 'Yes. Within one batch, a counter orders the UUIDs that share a millisecond. Two separate batches made in the same millisecond may overlap, because each batch starts its own counter.'
relatedGuideIds: [uuid-v4-vs-v7]
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## How to read a UUID

Take `01a2a1ce-2642-70df-8ba6-f58cbd73d225`:

| Part | Meaning in v7 | Meaning in v4 |
| --- | --- | --- |
| `01a2a1ce-2642` | Unix time in milliseconds | Random |
| `7` | Version | Always `4` |
| `0df` | Counter within the batch | Random |
| `8` | Variant, one of `8`, `9`, `a`, `b` | The same |
| `ba6-f58cbd73d225` | Random | Random |

Paste any UUID under **Read a UUID**, below the generator, to see its version. For versions 1, 6 and 7 it also shows when the UUID was created. The time comes from the UUID itself, so it is only as right as the clock of the computer that made it.

## Creating UUIDs in your own code

For test data or a handful of rows, a list from this page is enough. A program should create its own:

- **Browser and Node.js:** `crypto.randomUUID()` returns a v4 UUID. In a browser it works only on HTTPS pages and localhost.
- **PostgreSQL:** `gen_random_uuid()` returns v4 from version 13. Version 18 added `uuidv7()`.
- **Python:** `uuid.uuid4()` is in the standard library. `uuid.uuid7()` arrived in Python 3.14.

Store UUIDs in a `uuid` or 16-byte binary column where the database has one. As text, each takes 36 bytes.

## Troubleshooting

**"Count must be an integer between 1 and 1000."** The Count field is empty, has a decimal or is outside the range. For more than 1,000, generate several batches and combine the files.

**A system rejects the UUID.** Many validators accept only the 36-character form, so turn **Include hyphens** on and **Uppercase hex** off. Some older libraries know only versions 1 to 5 and refuse v7.

**v7 UUIDs do not sort correctly in SQL Server.** The `uniqueidentifier` type compares the last group first, so the time at the front does not decide the order.

## Limits and privacy<span id="limits-and-resource-protection"></span>

One batch has at most `1,000` UUIDs. They are created with your browser's cryptographic random number generator, are not sent to our servers and are gone when you reload the page. We keep no list, so the site cannot tell you whether an ID was used before.
