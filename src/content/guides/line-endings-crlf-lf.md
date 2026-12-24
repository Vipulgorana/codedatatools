---
title: 'CRLF and LF: fix line endings in Git and scripts'
description: Why Git marks every line as changed, why a script says "required file not found", what the CRLF warning means, and a .gitattributes file that ends it.
topic: text
datePublished: 2026-12-24
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [text-diff, hex-to-text]
---

Windows programs often end a line with two characters, CR and LF. Linux and macOS use only LF. The extra CR is invisible, but Git sees it as a change and a shell reads it as part of your command. For most projects one line in a `.gitattributes` file settles it: `* text=auto`.

## How to recognize it

| What you see | What happened |
| --- | --- |
| Git shows every line as changed, but both sides look the same | The line endings of the file changed |
| `^M` at the end of lines in `git diff` | The new version has CR |
| `./run.sh: cannot execute: required file not found` | The first line of the script ends with CR |
| `cd: $'/tmp\r': No such file or directory` | The CR became part of the folder name |
| `syntax error: unexpected end of file` | Bash didn't recognize `then` or `fi` with a CR |
| A password or setting from `.env` is wrong | The value ends with CR |

We produced all of these with Bash and Git 2.43 by adding CR to files that worked before. The second script error misleads the most: the file is there, but Linux looks for a program called `/bin/bash` plus an invisible character.

## Check a file

```sh
file run.sh             # ASCII text, with CRLF line terminators
git ls-files --eol      # what Git stores (i/) and what is on your disk (w/)
```

For a few copied lines, use the [Hex to Text Converter](/hex-to-text) with **Text to hex**. A line that ends in `0d 0a` has CR and LF, one that ends in `0a` has only LF. Some browsers and editors change the endings when you paste, so check the file itself if you can.

## Change it once

```sh
sed -i 's/\r$//' run.sh   # Linux
dos2unix run.sh           # if it is installed
```

In Visual Studio Code, click **CRLF** in the bar at the bottom, choose **LF** and save.

## Settle it for the whole team

Put a file called `.gitattributes` in the main folder of the repository:

```text
* text=auto
*.sh text eol=lf
*.bat text eol=crlf
```

With the first line, Git stores all text files with LF, whatever each person has on their disk. The other two protect files that only work with one kind of ending. Then bring the existing files in line and commit the result:

```sh
git add --renormalize .
git commit -m "Normalize line endings"
```

Do this when few branches are open, because the commit touches many lines.

The setting `core.autocrlf` does something similar, but only on the computer where it's set. One person without it is enough to bring the problem back. `.gitattributes` is part of the repository and applies to everybody.

## What does this warning mean?

```text
warning: in the working copy of 'a.txt', CRLF will be replaced by LF the next time Git touches it
```

Nothing is broken. Git tells you that it stores the file with LF and that your copy will look like that after the next checkout. With `.gitattributes` in place you can ignore it.

## Compare without the noise

`git diff --ignore-space-at-eol` hides the difference, so you can find the lines that really changed. For two texts outside of Git, the [Text Diff](/text-diff) compares the lines and not their endings.

## References

- [Git: gitattributes](https://git-scm.com/docs/gitattributes)
- [Git: git-config, core.autocrlf](https://git-scm.com/docs/git-config#Documentation/git-config.txt-coreautocrlf)
- [GitHub Docs: Configuring Git to handle line endings](https://docs.github.com/en/get-started/git-basics/configuring-git-to-handle-line-endings)
