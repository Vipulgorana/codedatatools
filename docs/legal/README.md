# Legal and site pages

`/privacy`, `/terms`, `/about` and `/contact` are published from `src/content/pages/`. The founder approved adding them on 2026-12-22. **The text has had no legal review** (RISKS.md Q5).

The founder asked for a rewrite of `/privacy` and `/terms` on 2026-12-22 because they read as generic. The rewrite was merged under the standing merge approval (AGENTS.md §6). **Get the founder's yes to the final wording before the production deploy.**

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

5. The privacy policy names legitimate interest as the reason for handling connection details and emails. Is that right for each target market?
6. India's DPDP Rules give up to 90 days to answer a request. The policy gives no number. Should it?

## Promises the text makes

The founder needs to be able to keep these:

- Emails are kept only as long as a request needs them, and are deleted sooner on request.
- Anyone, in any country, can ask for a copy, correction or deletion of what is held about them.
- Rights requests and complaints to `support@codedatatools.com` are answered.
- The privacy policy is updated before statistics or advertising are added, and names the companies involved.

## Keeping the pages true

- Set `dateModified` to the launch date if production goes live later, and whenever the text changes.
- Update the privacy policy before adding analytics (Prompt 24), ads (Prompt 25), a new `localStorage` key or any third party.
- `tests/unit/legal-pages.test.ts` fails if a tool result, stored value or header quoted in the text is no longer true.
- `tests/unit/security-audit.test.ts` fails if the code uses a `localStorage` key that the privacy policy does not name.
- `pnpm check:build` fails if a placeholder such as `[[EFFECTIVE_DATE]]` reaches a built page.
