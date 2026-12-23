---
heading: Format or minify?
---

Use the [CSS Formatter](/css-formatter) when you need to read a stylesheet, for example to find the rule behind a style on a live site. Use the [CSS Minifier](/css-minifier) when the file is finished and you want browsers to download less.

Keep your original file. The minifier removes comments, and formatting the small version later does not bring them back.

## What stays the same

Both tools keep rules and declarations in the order you wrote them. Order matters in CSS: when two rules are equally specific, the later one wins. That is also why neither tool sorts properties or merges rules that look like duplicates.

They read plain CSS, so compile Sass or Less first. A typing mistake such as `colr: red` passes through both without a message. Your browser's developer tools will point it out.
