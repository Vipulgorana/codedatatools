# Legal and site pages

`/privacy`, `/terms`, `/about` and `/contact` are published from `src/content/pages/`. The founder approved adding them on 2026-12-22. **The text has had no legal review** (RISKS.md Q5).

The founder asked for a rewrite of `/privacy` and `/terms` on 2026-12-22 because they read as generic, and later the same day for a second, more professional and technically checked revision (branch `enhancement/privacy-terms-review`). The founder approved merging the second revision on 2026-12-22 ("merge it", PR 25), after a list of the changes and open points. That is not a legal review and not approval of a production deploy.

`/about` and `/contact` were revised in the same style on 2026-12-22 (branch `claude/project-thread-jhxlqd`). That version was not merged on its own.

On 2026-12-23 the founder asked for all four pages to follow comparable tool sites (Code Beautify, JSON Formatter, JSON Minify, BeautifyTools, JSON Checker) and to read as if a person wrote them. He had just asked whether those sites name a developer or a country, and they do not. The revision (branch `claude/project-thread-8scgg7`) therefore uses the site name only. The founder approved merging it on 2026-12-23 ("Merge as written", PR 32). That is not a legal review and not approval of a production deploy.

On 2026-12-24 the founder approved the Google Analytics text in `/privacy` (ADR-066, PR 89) after reading the changed passages. That is not a legal review and not approval of a production deploy.

On 2026-12-31 the founder approved the text about counting when a tool gives a result (ADR-126, PR 179) and its release, after reading the changed sentences: "Looks fine you can deploy". That is not a legal review.

## Facts supplied by the founder (2026-12-22)

The name and country are kept here for the legal review. Since 2026-12-23 the pages do not show them.

- Operator: Vipul G, an individual. CodeDataTools is the site's name, not a registered company.
- Country: India.
- Public contact: `support@codedatatools.com`. The founder confirmed that it receives mail.

The earlier terms said that "the laws of India" apply. The founder never confirmed that separately, and the clause was removed on 2026-12-23 because it names the country.

## Questions for a legal review

1. The operator is an individual, and the pages no longer name him or his country. Must they? Where the GDPR applies, [Article 13](https://eur-lex.europa.eu/eli/reg/2016/679/oj) requires the identity and contact details of the controller, so the policy as written may fall short.
2. Which privacy laws apply to the operator and to visitors (for example India's DPDP Act, the GDPR and UK GDPR, US state laws), and do they require more wording, such as a legal basis, a named grievance contact or a representative?
3. Is storing preferences in `localStorage` without a consent banner acceptable in the target markets?
4. The terms name no governing law. Is that acceptable, and are the warranty and liability sections enforceable without one?
5. The privacy policy names legitimate interest as the reason for handling connection details and emails. Is that right for each target market?
6. India's DPDP Rules give up to 90 days to answer a request. The policy gives no number. Should it?
7. The policy relies on legitimate interests only "where the GDPR or the UK GDPR applies". India's DPDP Act has no general ground of that kind ([section 7](https://www.indiacode.nic.in/bitstream/123456789/22037/2/a2023-22.pdf) lists specific uses). Which ground covers support emails and security records under Indian law, and must the policy name it?
8. If the UK GDPR applies, the Data (Use and Access) Act 2025 adds a duty to handle complaints and to acknowledge them within 30 days ([ICO](https://ico.org.uk/about-the-ico/what-we-do/legislation-we-cover/data-use-and-access-act-2025/the-data-use-and-access-act-2025-duaa-summary-of-the-changes/data-protection/)). Is a published process needed?
9. The served site includes the licence texts of its two fonts, but not those of its bundled software, icons and HTML entity table (MIT, Apache-2.0, BSD 3-Clause). The founder decided against a notices page on 2026-12-23 (ADR-053). Is one needed?

10. Is the consent banner (ADR-066) enough: asked only in the EEA, the UK and Switzerland, on by default elsewhere with a choice in the footer, Global Privacy Control taken as a no? Do other markets need a question or a notice first?

## Facts the founder needs to confirm

The repository cannot show these:

- **Cloudflare dashboard.** The earlier policy said that we see only totals, except for blocked requests. Cloudflare's documentation says that [Security Analytics](https://developers.cloudflare.com/waf/analytics/security-analytics/) covers all traffic on every plan, with samples of individual requests and a source IP filter. The policy now says that such samples can include an IP address.
- **Retention.** "Up to 31 days" for security events is from [Cloudflare's documentation](https://developers.cloudflare.com/waf/analytics/security-events/), checked 2026-12-22, not from the account.
- **Cookies.** Whether Bot Fight Mode (`__cf_bm`) or challenges (`cf_clearance`) are on. The preview host set no cookie when checked on 2026-12-22. It does send Network Error Logging headers.
- **Bot Fight Mode should stay off.** It always turns on JavaScript Detections ([Cloudflare](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/)), which need a nonce in the Content Security Policy. This site's policy has none and blocks inline scripts.
- **Email.** The founder will set up Cloudflare Email Routing for `support@` and `security@` (2026-12-22, later than the confirmation above, so test both again). Cloudflare [forwards messages in real time without storing them](https://developers.cloudflare.com/email-service/concepts/email-lifecycle/). The destination mailbox stores them, so its provider and the founder's own deletions decide how long they are kept. The policy describes this setup and is not true before it exists. Still open: the destination provider.

## Changes of meaning in the Terms

The founder left both to "whichever is legally fine", with other sites as examples (2026-12-22). Both are kept. This is precedent, not legal advice, so they stay part of the legal review.

- **Automated access.** The earlier terms said not to "point a script at" the site. The revision bans disruptive and abusive traffic, and permits crawlers, accessibility tools and browser automation that places no undue burden on the service. [GitHub's Acceptable Use Policies](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies) use the same test.
- **Ownership.** "What you put in is yours and so is what comes out" became "CodeDataTools claims no ownership", because users also process other people's data. [GitHub's terms](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service) say that users own their content, and also make them responsible for the right to post content that they did not create.

## Promises the text makes

The founder needs to be able to keep these:

- Emails are kept only as long as a request needs them, and are deleted sooner on request.
- Anyone, in any country, can ask for a copy, correction or deletion of what is held about them.
- Rights requests and complaints to `support@codedatatools.com` are answered.
- The privacy policy is updated before statistics or advertising are added, and names the companies involved.

## Keeping the pages true

- Set `dateModified` to the launch date if production goes live later, and whenever the text changes.
- The Google Analytics section describes settings in the founder's Google account (ADR-066). Change the text before changing a setting.
- Update the privacy policy before adding ads (Prompt 25), a new `localStorage` key or any third party.
- `tests/unit/legal-pages.test.ts` fails if a tool result, limit, stored value or header quoted in the text is no longer true, if the pages give different addresses or dates, or if one of them names a person or country as the operator.
- `tests/e2e/legal.spec.ts` checks old section links, the Share button, blocked storage, reflow from 320 px and accessibility in both themes.
- `tests/unit/security-audit.test.ts` fails if the code uses a `localStorage` key that the privacy policy does not name.
- `pnpm check:build` fails if a placeholder such as `[[EFFECTIVE_DATE]]` reaches a built page.
