# Legal and site page drafts

**Status: drafts, not published.** Nothing in this folder is built or linked. The text describes what the code does today, but it has not had legal review (RISKS.md Q5).

| File | Page | Still needed |
|---|---|---|
| `privacy.md` | `/privacy` | Effective date, Cloudflare log details, legal review |
| `terms.md` | `/terms` | Effective date, legal review |
| `about.md` | `/about` | Founder review |
| `contact.md` | `/contact` | Founder review, working mailbox |

## Facts supplied by the founder (2026-12-22)

- Operator name: CodeDataTools, written the way the site writes its name.
- Country: India.
- Public contact: `support@codedatatools.com`. The mailbox must receive mail before the pages are published.

"The laws of India" in the terms follows from the country. The founder has not confirmed it separately.

## Still open

| Placeholder | Meaning |
|---|---|
| `[[EFFECTIVE_DATE]]` | Publication date |
| `[[LOG_RETENTION]]` | How long request logs or metrics are available in the Cloudflare account. Check it once the account exists |

`pnpm check:build` fails if a placeholder like these reaches a built page.

## Questions for the legal review

1. CodeDataTools is the site's name. If it is not a registered business, must the pages also name the person or company behind it?
2. Which privacy laws apply to the operator and to visitors (for example India's DPDP Act, the GDPR and UK GDPR, US state laws), and do they require more wording, such as a legal basis, a named grievance contact or a representative?
3. Is storing preferences in `localStorage` without a consent banner acceptable in the target markets?
4. Are the warranty and liability sections enforceable under the chosen law?

## Before publishing

- Replace every placeholder and record the reviewer and date.
- Build the four routes, add them to the footer, sitemap and tests, and get the founder's publication approval (AGENTS.md §6).
- Check the text again if analytics (Prompt 24) or ads (Prompt 25) are added. Both change the privacy policy.
