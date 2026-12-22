# Legal and site page drafts

**Status: drafts, not published.** Nothing in this folder is built or linked. The text describes what the code does today, but it has not had legal review (RISKS.md Q5).

| File | Page | Still needed |
|---|---|---|
| `privacy.md` | `/privacy` | All facts below, Cloudflare log details, legal review |
| `terms.md` | `/terms` | Operator name, governing law, legal review |
| `about.md` | `/about` | Operator name |
| `contact.md` | `/contact` | Operator name, contact email |

## Facts only the founder can supply

| Placeholder | Meaning |
|---|---|
| `[[OPERATOR_NAME]]` | The person or registered business that runs the site, as it should appear publicly |
| `[[OPERATOR_LOCATION]]` | Country (and state, if relevant) of the operator |
| `[[CONTACT_EMAIL]]` | Public address for questions and privacy requests. It must receive mail |
| `[[GOVERNING_LAW]]` | Law and courts that apply to the terms, usually the operator's location |
| `[[EFFECTIVE_DATE]]` | Publication date |
| `[[LOG_RETENTION]]` | How long request logs or metrics are available in the Cloudflare account. Check it once the account exists |

`pnpm check:build` fails if a placeholder like these reaches a built page.

## Questions for the legal review

1. Which privacy laws apply to the operator and to visitors (for example India's DPDP Act, the GDPR and UK GDPR, US state laws), and do they require more wording, such as a legal basis, a named grievance contact or a representative?
2. Is storing preferences in `localStorage` without a consent banner acceptable in the target markets?
3. Are the warranty and liability sections enforceable under the chosen law?

## Before publishing

- Replace every placeholder and record the reviewer and date.
- Build the four routes, add them to the footer, sitemap and tests, and get the founder's publication approval (AGENTS.md §6).
- Check the text again if analytics (Prompt 24) or ads (Prompt 25) are added. Both change the privacy policy.
