# Legal and site pages

`/privacy`, `/terms`, `/about` and `/contact` are published from `src/content/pages/`. The founder approved adding them on 2026-12-22. **The text has had no legal review** (RISKS.md Q5).

## Facts supplied by the founder (2026-12-22)

- Operator: Vipul G, an individual. CodeDataTools is the site's name, not a registered company.
- Country: India.
- Public contact: `support@codedatatools.com`. The founder confirmed that it receives mail.

"The laws of India" in the terms follows from the country. The founder has not confirmed it separately.

## Questions for a legal review

1. The operator is an individual, named as "Vipul G". Do the pages need a full legal name or a postal address?
2. Which privacy laws apply to the operator and to visitors (for example India's DPDP Act, the GDPR and UK GDPR, US state laws), and do they require more wording, such as a legal basis, a named grievance contact or a representative?
3. Is storing preferences in `localStorage` without a consent banner acceptable in the target markets?
4. Are the warranty and liability sections enforceable under the chosen law?

## Keeping the pages true

- Set `dateModified` to the launch date if production goes live later, and whenever the text changes.
- Update the privacy policy before adding analytics (Prompt 24), ads (Prompt 25), a new `localStorage` key or any third party.
- `pnpm check:build` fails if a placeholder such as `[[EFFECTIVE_DATE]]` reaches a built page.
