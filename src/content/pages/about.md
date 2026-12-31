---
title: About CodeDataTools
description: 'CodeDataTools is a free set of online tools for JSON, XML, YAML, SQL, CSV, encoded text and more. How the tools work and how they are tested.'
lead: CodeDataTools is a free set of online tools for working with code, text and data. Use it to format JSON, check why an XML file won't parse, decode a token, compare two files or generate a password. You don't need an account.
dateModified: 2026-12-31
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
---

## How the site works

Most of the tools do one small job. You paste some text or open a file, and the result appears on the same page. The documentation is underneath, so you can ignore it until you need to know a limit, look up an error or read the specification behind a format.

If your JSON, YAML, XML or CSV has a syntax error, the message gives the line and column where the parser found it.

## Your data

The tools are written in JavaScript and run in your browser. What you enter is not uploaded to our servers, which matters when the file on your screen is a server config or an API response with customer records in it.

You can check this in the Network panel of your browser. The Privacy Policy has [the steps](/privacy#see-for-yourself), along with details of what the site stores on your device and what our hosting provider sees.

## When a conversion changes something

Formats don't always line up. [JSON Formatter](/json-formatter) leaves the digits of a large number exactly as you wrote them, and if an object has the same key twice it keeps both and warns you. [YAML to JSON](/yaml-to-json) keeps only the last value of a repeated key, again with a warning. You'll also see one when it has to replace a value that JSON can't represent, such as `.nan`.

Some changes come without a warning. The Terms of Use show [a few results you might not expect](/terms#where-results-can-surprise-you), and each tool page explains the rules for that tool.

## Testing

Automated tests run on every change to the site. The JSON parser is tested against [JSONTestSuite](https://github.com/nst/JSONTestSuite), and the Base64 tools against the test vectors in [RFC 4648](https://www.rfc-editor.org/rfc/rfc4648#section-10). We also run [axe](https://github.com/dequelabs/axe-core) to look for accessibility problems, in the light and dark themes and at desktop and phone sizes.

Automated tests miss things. If a tool gives you a wrong answer, or is hard to use with a keyboard or screen reader, please [tell us](/contact).

## Built with open source

The pages are generated with [Astro](https://astro.build/). The tools use [React](https://react.dev/), with [CodeMirror](https://codemirror.net/) for the text editors, and the styling is built on [Tailwind CSS](https://tailwindcss.com/). The fonts are [Inter](https://rsms.me/inter/) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/). The icons come from [Material Symbols](https://fonts.google.com/icons).

## <span id="who-runs-it"></span>Who runs the site

CodeDataTools is an independent project, not a registered company. One person runs it and pays for the domain and the hosting.

The tools are free and there is nothing to buy. There are no ads on the site at the moment.

Bug reports, corrections and requests for new tools are welcome. The [Contact page](/contact) has the addresses, and its bug report link opens an email with the questions already in it.
