---
title: Terms of Use
description: 'The terms for using CodeDataTools: free for work and personal projects, what to check in the results, and the limits of our liability.'
lead: Use the tools for anything lawful, at work or at home, and check the output before it goes anywhere important. The rest of this page is for the day something goes wrong.
dateModified: 2026-12-22
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Using the tools

Every tool is free, with no account and no paid tier. Commercial work is fine, and you don't have to credit us.

What you put in is yours and so is what comes out. If SQL Formatter tidies your query, it is still your query. The work happens in your browser and we don't receive a copy, as the [Privacy Policy](/privacy) explains.

If the data belongs to your employer or a client, their rules still apply. Check that you're allowed to open it in a web page before you do.

By using the site you accept these terms. If you don't, please don't use it.

## Where results can surprise you

The tools do what their pages say, which isn't always what you would guess. A few real cases:

| Tool | You give it | You get | Why |
|---|---|---|---|
| [YAML to JSON](/yaml-to-json) | `zip: 02134` | `"zip": 2134` | YAML 1.2 reads an unquoted `02134` as a number. Quote it to keep the zero |
| [JSON to CSV](/json-to-csv) | `null` and `""` | Two empty cells | CSV has no way to tell them apart |
| [JSON Repair](/json-repair) | `{active: True}` | `"active": true` | It guessed that you meant Python's `True`. Every guess is listed for you to check |
| [JWT Decoder](/jwt-decoder) | A forged token | Readable claims | Decoding shows what a token says. It doesn't check the signature |

None of these is a bug, and any of them would be a nasty surprise in a nightly import. Each tool's page lists its own limits. Keep the original file, and try the result on something small first.

## Passwords and other secrets

Password Generator doesn't save what it makes, so a password you lose is gone. Put it in a password manager before you close the tab, and don't generate one on a computer you don't trust.

## Things we ask you not to do

Don't use the site to break the law, to attack other people or to spread malware. Don't try to break the site itself, or point a script at it. If you have thousands of files to convert, a library on your own machine will be faster anyway. We may block traffic that causes trouble.

Found a security hole? Please tell [security@codedatatools.com](mailto:security@codedatatools.com) before you tell the internet.

You're welcome to link to any page. Please don't republish the site under another name, or suggest that we endorse something we've never heard of.

## When the site is down

There is no uptime guarantee. Tools can change, move or disappear, and some day one will be offline just when you need it. Nothing you type is stored, so there is nothing for us to restore after a crash. Don't let a deadline depend on this site.

## No warranty

The site is provided "as is" and "as available". To the extent the law allows, we give no warranty that it will be available, free of errors or suitable for a particular purpose.

## Liability

To the extent the law allows, we are not liable for indirect or consequential loss, or for lost data, profit or business, arising from your use of the site. Nothing in these terms limits liability that cannot be limited by law, or takes away rights you have as a consumer.

These two sections are in standard legal wording on purpose. In short, the tools are free, and we can't cover what a wrong result costs you.

## Who owns what

The CodeDataTools name, logo, design, text and code belong to Vipul G or to licensors. Quote a passage if it helps, with a link back. The open-source software, fonts and icons that the site uses stay under their own licences, and the [About page](/about) names the main ones.

If you think something here copies your work, email [support@codedatatools.com](mailto:support@codedatatools.com) with the address of the page and what it copies.

We link to standards and documentation on other sites. What they publish is up to them.

## Law and changes

Vipul G runs CodeDataTools as an individual from India, and "we" on this page means Vipul G. These terms are governed by the laws of India. If you're a consumer elsewhere, you also keep the protection your own country's law gives you.

We may update these terms, and the date at the top will show it. The new version applies to use after that date. If a court strikes out one part, the rest still stands.

If something has gone wrong, write to [support@codedatatools.com](mailto:support@codedatatools.com) first. It's the quickest way to get it fixed.
