---
definition: Generate universally unique identifiers (UUID v4 and RFC 9562 UUID v7) locally in your browser using the Web Crypto API. Create 1 to 1,000 identifiers per batch with toggleable uppercase hex and hyphen formatting, single-row copy, bulk copy, and plain-text download—without sending generated IDs over the network or storing history.
steps:
  - Choose UUID v4 (random, default) or UUID v7 (Unix timestamp sortable per RFC 9562).
  - Set the batch count (1 to 1,000) and toggle Uppercase hex or Include hyphens as needed.
  - Click Regenerate UUIDs to produce a fresh batch.
  - Copy any individual UUID or click Copy all / Download to export uuids.txt.
examples:
  - title: Standard UUID v4 batch (lowercase, hyphenated)
    input: 'version=v4 count=3 uppercase=false hyphens=true'
    note: Each call uses crypto.randomUUID() with version 4 bits and RFC 9562 variant 1 bits.
  - title: Monotonic UUID v7 batch without hyphens in uppercase
    input: 'version=v7 count=3 uppercase=true hyphens=false'
    note: Encodes a 48-bit millisecond Unix timestamp followed by a monotonic 12-bit batch sequence counter and 62 random bits so IDs sort strictly ascending.
options:
  - name: UUID version (v4 / v7)
    description: v4 (default) is pure cryptographic randomness (122 random bits) with zero embedded timing metadata. v7 follows RFC 9562 with a 48-bit Unix millisecond timestamp prefix and monotonic sub-millisecond counter so batches sort chronologically in databases.
  - name: Count (1–1,000)
    description: Number of UUIDs generated per batch.
  - name: Uppercase hex & Include hyphens
    description: Output format toggles (36-char canonical hyphenated vs 32-char compact hex).
errorReference:
  - code: UUID_INVALID_COUNT
    description: 'Count must be an integer between 1 and 1,000.'
faq:
  - question: When should I choose UUID v4 versus UUID v7?
    answer: Choose UUID v4 when identifiers must reveal zero creation-time information or match legacy systems. Choose UUID v7 (RFC 9562) for database primary keys and event logs where B-tree index locality and chronological sort order improve insert performance—keeping in mind that v7 exposes creation milliseconds.
  - question: How does batch ordering work for UUID v7 generated in the same millisecond?
    answer: UUID Generator initializes a monotonic 12-bit sub-millisecond counter (rand_a) and increments it sequentially across identifiers created during the same millisecond, advancing the virtual millisecond if 4,096 values would be exceeded so batches remain strictly sorted.
  - question: Are generated UUIDs stored or sent to any server?
    answer: No. All randomness comes strictly from browser Web Crypto APIs (crypto.randomUUID / crypto.getRandomValues) and exists only in active page memory.
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common use cases

- Generating database primary keys (`v7`) or correlation/request IDs (`v4`) offline without installing CLI packages.
- Preparing bulk test fixtures in canonical hyphenated or compact hex format.

## Common errors and troubleshooting

- **Count rejected (`UUID_INVALID_COUNT`):** Enter a whole number from 1 to 1,000.
- **A system rejects the value:** Turn on **Include hyphens** and turn off **Uppercase hex** to get the canonical form.

## Limits and resource protection

- Runs synchronously in browser memory using native Web Crypto APIs, capped at `1,000` UUIDs per batch. No values are persisted to `localStorage`, URLs, logs, or network requests.
