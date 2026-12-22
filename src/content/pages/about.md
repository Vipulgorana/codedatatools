---
title: About CodeDataTools
description: 'CodeDataTools is a free set of browser-based tools for code, text and data. How the tools work, how they are tested, and who operates the site.'
lead: CodeDataTools is a free collection of tools for formatting, validating, converting, comparing and generating code, text and data. The tools run in your browser and need no account. Vipul G, an individual based in India, builds and operates the site.
highlights:
  heading: How the tools work
  items:
    - icon: lock
      title: Local processing
      text: Tools process your input in the browser. It is not uploaded to our servers.
    - icon: terminal
      title: Tool first, documentation below
      text: Each tool page opens with the workspace. Instructions, examples and technical references follow it.
    - icon: error
      title: Errors with a position
      text: For JSON, YAML, XML and CSV syntax errors, the message includes the line and column where the parser found the problem.
    - icon: description
      title: Documented limits
      text: Each tool page states its limits, lists its error and warning codes, and links to the specifications or documentation it refers to.
dateModified: 2026-12-22
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Why the tools run locally

Debugging often involves data that you may not want, or be allowed, to send to a third party: a configuration file with internal hostnames, an API response with customer records, or an access token. CodeDataTools handles these tasks with JavaScript in the browser, so formatting a file or decoding a token does not require sending it to a server.

You can check this in your browser's Network panel. The Privacy Policy lists [the steps](/privacy#see-for-yourself), and also covers what the site stores on your device and what our hosting provider processes.

## How conversions handle your data

Formatting and conversion can change data in ways that are easy to miss. Two examples show how the tools handle large numbers, duplicate keys and unsupported values:

- [JSON Formatter](/json-formatter) keeps the digits of large numbers as you wrote them. It also keeps duplicate keys, and shows a warning about them.
- [YAML to JSON](/yaml-to-json) keeps only the last value of a duplicate key, because its output is a JSON object with unique keys. It warns you when this happens, and when it replaces a value that JSON does not support, such as `.nan`.

Not every change produces a warning. The Terms of Use give [examples of results that may be unexpected](/terms#where-results-can-surprise-you), and each tool page describes its own conversion rules.

## How the tools are tested

Automated tests run on every change to the site. They include published test data where it exists: the JSON parser is tested with [JSONTestSuite](https://github.com/nst/JSONTestSuite), and the Base64 tools with the test vectors in [RFC 4648](https://www.rfc-editor.org/rfc/rfc4648#section-10).

The tests also check for accessibility problems with [axe](https://github.com/dequelabs/axe-core), in light and dark themes and at desktop and phone screen sizes. Automated checks do not find every problem. If a tool gives an incorrect result or is difficult to use with a keyboard or screen reader, please [report it](/contact).

## Built with open source

CodeDataTools uses the following open-source projects:

- [Astro](https://astro.build/) generates the pages.
- [React](https://react.dev/) and [CodeMirror](https://codemirror.net/) provide the tool workspaces and text editors.
- [Tailwind CSS](https://tailwindcss.com/) provides the styling framework.
- [Inter](https://rsms.me/inter/) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/) are the typefaces.
- [Material Symbols](https://fonts.google.com/icons) provides the icons.

## <span id="who-runs-it"></span>Operator and contact

CodeDataTools is an independent project operated by Vipul G. To report a bug, correct the documentation or suggest a tool, use the addresses on the [Contact page](/contact).
