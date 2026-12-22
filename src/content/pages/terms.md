---
title: Terms of Use
description: 'The terms for using CodeDataTools: permitted personal and commercial use, tool limitations, acceptable use, warranty and liability.'
lead: CodeDataTools provides browser-based utilities for personal and commercial use. These terms explain how you may use the website, your responsibilities when processing data and the limitations of the service.
dateModified: 2026-12-22
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## <span id="using-the-tools"></span>Permitted use

You may use every tool free of charge for any lawful purpose, including commercial work. No account or attribution is required.

CodeDataTools claims no ownership of the content you enter or the output you generate. You are responsible for ensuring that you have permission to use and process that content. This includes data that belongs to an employer, a client or another third party, and content that is subject to a license.

The tools process your input in your browser, and it is not uploaded to our servers. The [Privacy Policy](/privacy) describes this in detail.

By using the site, you accept these terms. If you do not accept them, do not use the site.

## <span id="where-results-can-surprise-you"></span>Accuracy and tool limitations

A tool can work as designed and still change your data in a way you did not intend. These examples show how four of our tools behave with default settings. Line breaks in the output are shown as spaces.

<div class="cdt-table-scroll" role="region" aria-label="Examples of tool behavior" tabindex="0">

| Tool | Input | Output | Explanation |
|---|---|---|---|
| [YAML to JSON](/yaml-to-json) | `zip: 02134` | `{ "zip": 2134 }` | In YAML 1.2, an unquoted `02134` is a number. Write `"02134"` to keep the leading zero |
| [JSON to CSV](/json-to-csv) | `[{"a":null,"b":""}]` | `a,b ,` | This converter writes `null`, empty strings and missing fields as empty cells, so the CSV does not show which was which |
| [JSON Repair](/json-repair) | `{active: True}` | `{ "active": true }` | Two corrections: the key is quoted, and Python's `True` becomes `true` |
| [JWT Decoder](/jwt-decoder) | A token with a forged signature | The decoded header and claims | Decoding does not verify the signature. The tool shows a notice that the signature is not verified |

</div>

JSON Repair reports the total number of corrections and lists the first 50 individually. If there are more, a notice says so, and you need to review the rest in the output. Corrections are based on common syntax mistakes and may not match what the author intended.

Each tool page describes the limits of that tool. Keep a copy of your original data, and review important output before you use it.

## <span id="passwords-and-other-secrets"></span>Sensitive information

Local processing reduces the exposure of your data, but it does not remove every risk. Before you enter sensitive information:

- **Credentials:** avoid using live passwords, API keys, authentication tokens or private keys when a sample or an expired value is enough.
- **Production and personal data:** remove or replace confidential values in configuration files and records, and follow the rules of the organization that owns the data.
- **Devices and extensions:** do not process sensitive data on a shared or untrusted device. Browser extensions with access to the page can read it.
- **Clipboard and downloads:** copied text and downloaded files can remain on your device after you leave the site.

Password Generator does not save the passwords it creates. Store a new password in a password manager before you close the page.

## <span id="things-we-ask-you-not-to-do"></span>Acceptable use

You must not use the site to:

- break the law, or attack or harm other people or their systems;
- create or distribute malware;
- disrupt the site, overload it or circumvent its security controls;
- send abusive automated traffic;
- impersonate CodeDataTools, or suggest that we endorse a product, service or person without our agreement;
- republish the site under another name.

Accessibility tools, search engine crawlers and browser automation that does not place an undue burden on the service are permitted. We may block traffic that disrupts the site or breaches these terms. You may link to any page.

### Reporting a security vulnerability

If you discover a security vulnerability, report it privately to [security@codedatatools.com](mailto:security@codedatatools.com). Include enough information for us to investigate, and do not include sensitive personal or production data. Please give us a reasonable opportunity to fix the issue before you publish details. The [Contact page](/contact#reporting-a-security-problem) lists what to include.

## <span id="when-the-site-is-down"></span>Service availability

We aim to keep CodeDataTools available and reliable. Maintenance, technical issues or changes to individual tools may occasionally interrupt access, and tools may be changed, moved or withdrawn. We do not guarantee uninterrupted availability.

We do not store your input or output and cannot restore it. Keep a copy of your original data.

## <span id="no-warranty"></span>Disclaimer of warranties

The site is provided "as is" and "as available". To the extent the law allows, we give no warranty that it will be available, free of errors or suitable for a particular purpose.

## <span id="liability"></span>Limitation of liability

To the extent the law allows, we are not liable for indirect or consequential loss, or for lost data, profit or business, arising from your use of the site. Nothing in these terms limits liability that cannot be limited by law, or takes away rights you have as a consumer.

## <span id="who-owns-what"></span>Intellectual property

The CodeDataTools name, logo, design, text and code belong to Vipul G or to licensors. You may quote short passages with a link to the source page.

The open-source software, fonts and icons used by the site remain under their own licenses. The [About page](/about#built-with-open-source) names the main projects.

If you believe that something on this site infringes your rights, email [support@codedatatools.com](mailto:support@codedatatools.com) with the address of the page and a description of the work concerned.

The site links to standards and documentation on other websites. We do not control their content.

## <span id="law-and-changes"></span>Governing law and updates

CodeDataTools is operated by Vipul G, an individual based in India. In these terms, "we" and "us" mean Vipul G. These terms are governed by the laws of India. If you are a consumer in another country, you also keep the protection that the law of your country gives you.

We may update these terms. The date at the top of this page shows when the current version took effect, and each new version applies to use of the site after its effective date. If a court finds part of these terms invalid, the rest remains in effect.

For questions about these terms or a problem with the site, email [support@codedatatools.com](mailto:support@codedatatools.com).
