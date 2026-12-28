---
title: 'UUID v4 vs v7: which one to use'
description: Compare random v4 and time-ordered v7 UUIDs, see what each means for a database index and for privacy, and learn how to switch an existing table.
topic: time
datePublished: 2026-12-23
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [uuid-generator, random-string-generator, unix-timestamp-converter, uuid-decoder]
---

Use v7 for primary keys in a database. Use v4 when an ID must not tell anyone when it was made. Both are 128 bits long, look alike and fit the same column type.

If you only need a few now, the [UUID Generator](/uuid-generator) makes both kinds, up to 1,000 at a time.

## What is inside

| Property | v4 | v7 |
| --- | --- | --- |
| Content | Random | Time in milliseconds, then random |
| Random bits | 122 | Up to 74 |
| Order | None | By creation time |
| Shows its age | No | Yes |

The first digit of the third group is the version, as in `01a2a1ce-2642-7…`. The first 12 digits of this v7 value are the time, here 23 December 2026.

## Why order helps a database

A primary key is usually kept in a sorted index. Random v4 values go to random places in it, so a large table keeps touching different pages, and more of the index has to stay in memory. New v7 values go to the end, like a counter. RFC 9562, the UUID standard, names poor index locality as a weakness of versions that are not ordered by time.

We tried it with one million rows in PostgreSQL 16, loaded into an empty table with a `uuid` primary key:

| Property | v4 | v7 |
| --- | --- | --- |
| Loading the rows | 2.6 to 3.3 s | 1.3 to 1.4 s |
| Size of the index | 39.1 MB | 31.6 MB |

The index is larger with v4 because new values keep splitting pages that then stay partly empty. Our whole index fitted in memory. The gap grows once it no longer does, because each random insert may then have to read a page from disk first.

With a few thousand rows you won't notice any of this. In MySQL with InnoDB the table itself is stored in the order of the primary key, so the effect is larger there.

## What v7 gives away

Anyone who sees a v7 ID can read when it was created, to the millisecond. In a list of orders that may be fine. For user accounts or medical records it may not be. A common way out is a v7 key inside the database and a separate random ID in public URLs.

Neither version is a secret. RFC 9562 warns against assuming that UUIDs are hard to guess, so check access rights even if the URL holds a random ID. For password reset links and API keys, use a longer random token, for example from the [Random String Generator](/random-string-generator).

## Store it as 16 bytes

The text form takes 36 characters. Use the `uuid` type in PostgreSQL and `BINARY(16)` in MySQL. In InnoDB every secondary index also holds the primary key, so a long key costs space several times.

SQL Server is a special case. Its `uniqueidentifier` type compares the last group first, so v7 values are not in time order there.

## Creating v7

- **PostgreSQL 18:** `uuidv7()`. Older versions have `gen_random_uuid()`, which gives v4.
- **Python 3.14:** `uuid.uuid7()`.
- **JavaScript:** `crypto.randomUUID()` gives v4 only. Use a library for v7.
- **A few for testing:** the [UUID Generator](/uuid-generator) creates both versions.

## Changing an existing table

You can keep the old values. v4 and v7 fit in the same column and can never be equal, because the version digit differs. Only the code that creates new IDs has to change. Old rows stay scattered in the index, and new rows go to the end.

Do not sort by the ID to get rows by date in such a table, because the v4 part has no order. Even with v7 alone, rows made on different servers in the same moment can be slightly out of order. Keep a `created_at` column when the time matters.

## References

- [RFC 9562: Universally Unique IDentifiers](https://datatracker.ietf.org/doc/html/rfc9562)
- [PostgreSQL 18: UUID functions](https://www.postgresql.org/docs/18/functions-uuid.html)
- [MySQL: clustered and secondary indexes](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html)
- [Python: uuid](https://docs.python.org/3/library/uuid.html)
