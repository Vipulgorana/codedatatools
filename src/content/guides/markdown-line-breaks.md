---
title: 'Markdown line breaks that work everywhere'
description: Why a new line disappears in Markdown, four ways to force a break, what works in tables and lists, and where GitHub and MkDocs show the same text differently.
topic: text
datePublished: 2026-12-24
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds:
  - markdown-viewer
  - html-to-markdown
  - markdown-to-pdf
---

A single new line in Markdown is only a space. Leave an empty line to start a new paragraph. For a break inside a paragraph, end the line with a backslash or two spaces, or write `<br>`.

```md
Pack 4\
Shelf 12

Next paragraph.
```

## Which way works where?

We ran the same text through three programs: Pandoc in its GitHub mode, our [Markdown Viewer](/markdown-viewer), and Python-Markdown, which MkDocs uses.

| You write | GitHub style | Python-Markdown |
| --- | --- | --- |
| Enter | A space | A space |
| Two spaces, Enter | Break | Break |
| Backslash, Enter | Break | Shows the `\` |
| `<br>` | Break | Break |
| Empty line | New paragraph | New paragraph |

Two spaces work everywhere, but nobody can see them, and many editors delete spaces at the end of a line when you save. The backslash is visible and safe on GitHub. `<br>` is the one that you can see and that works in all three.

## Comments on GitHub are different

In a comment, an issue or a pull request, GitHub turns every new line into a break. In a `.md` file it doesn't. That's why a text looks right in the comment box and becomes one long paragraph after you paste it into the README.

Slack, Discord and most chat programs also keep single new lines.

## In a table

A table row has to stay on one line, so only `<br>` helps:

```md
| Day | Opening hours |
| --- | --- |
| Saturday | 9:00 to 12:00<br>14:00 to 18:00 |
```

## In a list

A second paragraph belongs to the list item only if it is indented to where the text of the item begins. For `1. ` that is three spaces:

```md
1. Stop the server.

   Wait until the log says "stopped".
2. Copy the files.
```

Without the three spaces the list ends after the first item, and "2. Copy the files." turns into ordinary text.

Python-Markdown wants **four** spaces here. With three it does exactly that: it ends the list. If you write for MkDocs, indent everything in lists by four. GitHub accepts four as well, so four is the safe choice for both.

## A list that isn't a list

```md
We need:
- paper
- pens
```

On GitHub this is a list. In Python-Markdown it's one paragraph: "We need: - paper - pens". An empty line before the first item fixes it, and it's a good habit anyway.

The opposite also happens. `#Title` without a space is a heading in Python-Markdown and plain text on GitHub. Write `# Title`.

## Look before you publish

Paste the text into the [Markdown Viewer](/markdown-viewer) and look at the preview or at the HTML. It follows the rules of GitHub for `.md` files. A `<br />` in the HTML is a break. If you only see a new line in the code there, the browser will show a space.

## References

- [CommonMark: Hard line breaks](https://spec.commonmark.org/0.31.2/#hard-line-breaks)
- [GitHub Docs: Basic writing and formatting syntax](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax)
- [Python-Markdown: Differences from other implementations](https://python-markdown.github.io/#differences)
