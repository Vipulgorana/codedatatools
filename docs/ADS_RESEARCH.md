# Advertising and consent research (Prompt 25 groundwork)

Checked 2026-12-22. This is research, not legal advice, and it adds no ad code. It answers the first half of RISKS.md Q3 and feeds ADR-012, where the decision is recorded (tool pages and guide articles).

**How far to trust this.** The Google pages were read through a fetch tool that returns a summary, mostly from copies one to six weeks old. Read each linked page again before building, because Google changed AdSense consent settings several times in 2026. Items marked *inference* are our reading, not a published rule.

## 1. What Google requires

| Topic | Requirement | Effect on this site |
|---|---|---|
| Consent platform | Personalised ads in the EEA, UK and Switzerland need a Google-certified consent platform (CMP) that uses the IAB TCF. Without one, only non-personalised or limited ads may be eligible ([source](https://support.google.com/adsense/answer/13554116?hl=en)) | A home-made banner is not enough for personalised ads |
| Non-personalised ads | They still use cookies, so consent is still needed where local law requires it ([source](https://www.google.com/about/company/user-consent-policy-help.html)) | "Non-personalised only" does not remove the banner |
| Limited ads | Served without consent for personalisation. Google still uses cookies and local storage to detect invalid traffic, and says that use needs no consent. It leaves the legal responsibility with the publisher ([source](https://support.google.com/adsense/answer/14210870)) | Not a clear way to avoid a banner; a question for a legal review |
| Consent notice | Name the third parties, mention ads personalisation on the first layer, link to Google's data-use page, ask for a clear action, keep records, and make withdrawal as easy as consent ([source](https://www.google.com/about/company/user-consent-policy-help.html)) | Needs a permanent "Privacy choices" link on every page with ads |
| Privacy policy | Disclose third-party cookies, web beacons and IP addresses, name the ad vendors, and link to Google's Ads Settings and aboutads.info for opting out ([source](https://support.google.com/adsense/answer/1348695?hl=en), [source](https://support.google.com/publisherpolicies/answer/10437794)) | `/privacy` must change before the first ad, as it already promises |
| Pages without content | No ads on pages with little or no publisher content, or on pages used for navigation, alerts, errors or thank-you messages ([source](https://support.google.com/publisherpolicies/answer/11112688)) | Rules out 404 and `/contact`. `/`, `/tools`, `/guides` and category pages are mostly navigation, so treat them as excluded (*inference*) |
| Ads near controls | Keep ads away from buttons, menus and applications where they invite accidental clicks. Google recommends at least 150 px from games ([source](https://support.google.com/adsense/answer/1346295?hl=en)) | Supports the DESIGN.md §5.9 rule. No distance is published for tools like ours |
| Refreshing | No refreshing an ad or page unless the user asks for it (same source) | Processing input must never reload an ad |
| Label | Only "Advertisements" or "Sponsored Links" (same source) | **Conflict:** DESIGN.md §5.9 and the approved screens say "Advertisement" |
| Frames | Ads may not sit in a frame inside another page ([source](https://support.google.com/adsense/answer/3394713?hl=en)), or on pages that frame someone else's site without permission ([source](https://support.google.com/adsense/answer/48182?hl=en)) | The ad cannot be isolated in our own iframe. See option (c) below for framing the editor instead |
| Personal data | Never pass Google anything it could recognise as personal data, including in URLs ([source](https://support.google.com/adsense/answer/6156630?hl=en)) | Already met: input never reaches URLs (AGENTS.md R8) |
| Site approval | Substantial, original content and clear navigation ([source](https://support.google.com/adsense/answer/10015918?hl=en)). Verification usually takes days and can take 2–4 weeks ([source](https://support.google.com/adsense/answer/12169212)) | Needs the production site. Verification works through `ads.txt` or a meta tag, so no ad script is needed on the home page or tool pages |

Google's settings that work against this site's privacy position:

- **Auto ads** expect the script on every page ([source](https://support.google.com/adsense/answer/9261307?hl=en)). Excluding a page stops ads there, but Google does not say that it stops the script. Use manual ad units, and leave the script out of pages without ads.
- **"Optimize consent message"** can show a non-blocking message that relies on legitimate interest instead of asking. It is on by default in most cases. Turning it off completely also means turning off "Maximize message coverage" ([source](https://support.google.com/adsense/answer/18189118)).
- The European message can have two buttons or three. Use the three-button version, which includes "Do not consent" ([source](https://support.google.com/adsense/answer/10961068?hl=en)).
- Since August 2026 Google also uses IP addresses for ads in the EEA, UK and Switzerland. The consent platform must declare this as TCF Feature 3 ([press report](https://ppc.land/google-to-bring-ip-based-ads-to-eea-publishers-from-august-3/)).

## 2. Laws by region

| Region | Position on 2026-12-22 |
|---|---|
| EU | Consent before non-essential storage still applies. The Digital Omnibus would change cookie rules, but Parliament has no position yet and nothing is adopted ([secondary source, November 2026](https://consentio.cz/en/blog/digital-omnibus-and-cookies-what-changes/)). Do not plan around it |
| UK | Consent is still required. In May 2026 the ICO advised the government to allow some low-risk ads without it, but that is not law ([law firm summary](https://www.lewissilkin.com/insights/2026/05/21/ico-advises-government-on-consent-free-route-for-low-risk-online-advertising-102mvcn)). The ICO page itself could not be opened |
| US states | More state laws take effect on 2027-01-01, including Oklahoma, Louisiana, Alabama and Vermont ([source](https://support.google.com/adsense/announcements/9189068?hl=en)). AdSense offers restricted data processing, which turns off ads based on past behaviour ([source](https://support.google.com/adsense/answer/9560818?hl=en)), and applies it itself for some states when a browser sends Global Privacy Control ([example](https://support.google.com/adsense/answer/18818765)). The simplest choice is restricted processing for all US visitors |
| India | The operator is in India. The notice and consent rules of the DPDP Rules 2025 start on 2027-05-13 ([law firm summary](https://www.barandbench.com/law-firms/view-point/meity-notifies-final-digital-personal-data-protection-rules-2025)). How they apply to ad cookies here is a question for a legal review |

## 3. Technical findings

1. **The current CSP blocks AdSense.** Google supports only a nonce-based strict CSP, not a list of allowed domains, and says that a more permissive policy may also be used ([source](https://support.google.com/adsense/answer/16283098?hl=en)). There are two ways to do this:
   - *Permissive policy on ad pages only,* set in `public/_headers`. The site stays assets-only (ADR-002). The rule must first detach the site-wide header with `! Content-Security-Policy`, because Cloudflare joins repeated headers ([source](https://developers.cloudflare.com/workers/static-assets/headers/)).
   - *Nonce policy,* which needs a Worker to write a new nonce into each response. This changes ADR-002. Those requests count towards the Workers plan, fail with 429 above the free limit ([source](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations)), and ignore `_headers`, so the Worker must set every security header itself.
2. **Keeping the script off chosen pages works because each page is a full page load.** The site has no client-side router. Adding one later (for example Astro's `ClientRouter`) would carry the ad script into pages without ads.
3. **Pages without ads are not fully isolated.** All pages share an origin, so an ad script on any page can read the `cdt:*` preferences, including favourite and recent tool IDs. It could also open a tool page in a new window and read it, which would be hostile behaviour but is technically possible. Only a separate origin for ads or editors removes this.
4. **Tool documentation makes promises that ads would break.** At least `jwt-decoder.md` and `random-string-generator.md` say there are no network requests or cookies. `/privacy` says that only this site's scripts can run, shows the current CSP as proof, and calls browser extensions and the clipboard the only two gaps. All of these must change before the first ad under option (b). "Your input is not uploaded to our servers" stays true. Since 2026-12-31 `/about` also says "a clean, ad-free interface" (section "About the project"). That sentence, and "There are currently no ads on the site" in `/privacy`, must be gone from production before the first ad is shown.

## 4. Readiness today

- Production is not deployed, so there is no public site for Google to review.
- There were two guides, about 260 and 240 words long, when this was written. There are twelve since 2026-12-23. Option (b) does not depend on them, but Google's review looks at the content of the whole site.
- There is no traffic data, so this document makes no revenue estimate.
