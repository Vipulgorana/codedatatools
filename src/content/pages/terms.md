---
title: Terms of Use
description: 'The terms for using CodeDataTools at home or at work: what you can do with the tools, where their results need checking, and our liability.'
lead: You can use CodeDataTools for free, for personal or commercial work. These terms cover what we ask of you, what the tools can get wrong, and what we are and aren't responsible for.
dateModified: 2026-12-25
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
---

## Using the tools

Every tool is free to use for any lawful purpose, including paid work. You don't need an account and you don't have to credit us.

We claim no ownership of what you put into a tool or what comes out of it. It is up to you to make sure you are allowed to use and process that content, particularly if it belongs to your employer, a client or someone else, or comes with a license.

The tools process your input in your browser, and it is not uploaded to our servers. The [Privacy Policy](/privacy) goes into more detail.

By using the site, you accept these terms. If you do not accept them, do not use the site.

## <span id="where-results-can-surprise-you"></span>Check your results

A tool can do exactly what it was designed to do and still change your data in a way you didn't want. Here are four examples, using the default settings. Line breaks in the output are shown as spaces.

<div class="cdt-table-scroll" role="region" aria-label="Examples of tool behavior" tabindex="0">

| Tool | Input | Output | Explanation |
|---|---|---|---|
| [YAML to JSON](/yaml-to-json) | `zip: 02134` | `{ "zip": 2134 }` | In YAML 1.2, an unquoted `02134` is a number. Write `"02134"` to keep the leading zero |
| [JSON to CSV](/json-to-csv) | `[{"a":null,"b":""}]` | `a,b ,` | This converter writes `null`, empty strings and missing fields as empty cells, so the CSV does not show which was which |
| [JSON Repair](/json-repair) | `{active: True}` | `{ "active": true }` | Two corrections: the key is quoted, and Python's `True` becomes `true` |
| [JWT Decoder](/jwt-decoder) | A token with a forged signature | The decoded header and claims | Decoding does not verify the signature. The tool shows a notice that the signature is not verified |

</div>

JSON Repair tells you how many corrections it made and lists the first 50 individually. If there were more, a notice says so, and you will have to check the rest in the output. It works from common syntax mistakes, so its guess may not be what the author meant.

The limits of each tool are on its page. Keep a copy of your original data, and look over anything important before you use it.

## <span id="passwords-and-other-secrets"></span>Passwords and private data

Processing data in your browser lowers the risk of exposing it. It doesn't remove the risk. Don't use a live password, API key, token or private key if a sample or an expired one would do. Take confidential values out of config files and records first, or replace them, and follow the rules of whoever owns the data.

Avoid working with sensitive data on a shared computer or one you don't trust. Browser extensions with access to the page can read it, and copied text and downloaded files can still be on the device after you leave the site.

Password Generator does not save the passwords it creates. Put a new one in your password manager before you close the page.

## <span id="things-we-ask-you-not-to-do"></span>What you must not do

You must not use the site to:

- break the law, or attack or harm other people or their systems;
- create or distribute malware;
- disrupt the site, overload it or get around its security controls;
- send abusive automated traffic;
- impersonate CodeDataTools, or suggest that we endorse a product, service or person without our agreement;
- republish the site under another name.

Accessibility tools and search engine crawlers are fine, and so is browser automation that doesn't put an undue load on the site. We may block traffic that disrupts the site or breaks these terms. You may link to any page.

### Security vulnerabilities

If you find a vulnerability, report it privately to [security@codedatatools.com](mailto:security@codedatatools.com). Give us enough detail to investigate, leave out sensitive personal or production data, and allow us a reasonable amount of time to fix it before you publish. The [Contact page](/contact#reporting-a-security-problem) says what to include.

## <span id="when-the-site-is-down"></span>Availability

We try to keep the site up and working, but we can't guarantee it. Maintenance or a technical fault may interrupt access from time to time, and a tool may be changed, moved or withdrawn.

We don't store your input or output, so we can't restore it if something goes wrong.

## No warranty

The site is provided "as is" and "as available". To the extent the law allows, we give no warranty that it will be available, free of errors or suitable for a particular purpose.

## <span id="liability"></span>Limitation of liability

To the extent the law allows, we are not liable for indirect or consequential loss, or for lost data, profit or business, arising from your use of the site. Nothing in these terms limits liability that cannot be limited by law, or takes away rights you have as a consumer.

## <span id="who-owns-what"></span>Who owns the site

The CodeDataTools name, logo, design, text and code belong to us or to our licensors. You may quote short passages if you link to the source page.

The open-source software, fonts and icons we use keep their own licenses. The main ones are listed on the [About page](/about#built-with-open-source).

If you think something here infringes your rights, email [support@codedatatools.com](mailto:support@codedatatools.com) with the address of the page and a description of the work.

We link to standards and documentation on other websites and have no control over what they publish.

## <span id="law-and-changes"></span>Changes and contact

We may update these terms. The date at the top of the page shows when the current version took effect, and a new version applies to use of the site from its own date onward. If a court finds part of these terms invalid, the rest still applies.

CodeDataTools is an independent project, not a registered company. In these terms, "we" and "us" mean its operator. Send questions to [support@codedatatools.com](mailto:support@codedatatools.com).
