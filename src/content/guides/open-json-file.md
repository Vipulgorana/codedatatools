---
title: 'How to open and view a JSON file'
description: Open a .json file with a text editor, a browser, a tree viewer or Excel, see what each one is good for, and learn what to do when it will not open.
topic: data
datePublished: 2026-12-23
dateModified: 2026-12-26
status: published
# Published on the founder's standing permission of 2026-12-23. He has not read this text yet.
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-23
relatedToolIds: [json-viewer, json-formatter, json-to-csv, json-validator, lottie-viewer, json-visualizer]
---

A JSON file is plain text, so you already have something that opens it. Drag the file into an empty browser tab, or open it with Notepad on Windows or TextEdit on a Mac. You do not need to install anything.

Reading it is the harder part, because many programs save JSON as one long line. Which way is best depends on what you want to do:

| You want to | Use |
| --- | --- |
| Take a quick look | A browser |
| Find a value in a large file | A tree viewer |
| Change something | A text or code editor |
| Work with rows and columns | Excel or another spreadsheet |

## In a browser

Press Ctrl+O (⌘+O on a Mac) and choose the file.

- **Firefox** shows the data as a list that you can fold and search.
- **Chrome and Edge** show the text as it is. Select **Pretty-print** at the top to get one value per line.

Be careful with long numbers in Chrome. We opened this file in version 159:

```json
{ "id": 7203685477580712345, "price": 12.50 }
```

With Pretty-print on, the ID was shown as `7.203685477580712e+18` and the price as `12.5`. The file itself had not changed, but copying that ID would give you a wrong one. Clear the checkbox before you copy a number. [Large numbers in JSON](/guides/large-numbers-in-json) explains why this happens.

## As a tree

A tree shows the top level first, and you open only the branches you need. Open the file in the [JSON Viewer](/json-viewer) with **Upload** and select **View JSON tree**. Then type a word into the filter to find a key or a value anywhere in the file. Numbers appear exactly as they are in the file, and the file is not sent to a server.

If you would rather read indented text, use the [JSON Formatter](/json-formatter).

## In a text editor

Use an editor when you want to change the file. On Windows, right-click it, choose **Open with** and pick Notepad. On a Mac, Control-click it, choose **Open With** and pick TextEdit. A code editor such as Visual Studio Code also colors the text and marks mistakes.

Two things break JSON files easily:

- **Curly quotes.** JSON needs straight quotes (`"`). Word processors, and TextEdit with smart quotes turned on, may replace them as you type.
- **A second file ending.** Notepad can save `settings.json` as `settings.json.txt`. Choose **All files** as the type when you save.

Make a copy before you edit a settings file. A single missing comma can stop the program that reads it.

## In Excel

Double-clicking does not give you a table. In Excel for Windows, use the **Data** tab, then **Get Data**, **From File** and **From JSON**. The file opens in the Power Query editor, where you turn the records into rows and columns.

For a simple list of records, [JSON to CSV](/json-to-csv) is quicker, and any spreadsheet can open the result. Import long IDs as text, because a spreadsheet rounds them too.

## Can you play a JSON file?

Yes, if it is an animation. Many moving icons and loading screens are saved in a format called Lottie, and those files end in `.json` too. A text editor shows only numbers.

To check, look near the start of the file for short names such as `"fr"`, `"ip"`, `"op"` and `"layers"`. Open the file in the [Lottie Viewer](/lottie-viewer) to play it, slow it down or save a frame as a picture. Any other JSON file holds data, so there is nothing to play.

## On the command line

Both of these print the file with indentation:

```text
jq . data.json
python3 -m json.tool data.json
```

`python3 -m json.tool` writes `12.50` as `12.5` and turns `ë` into `\u00eb` unless you add `--no-ensure-ascii`. In jq 1.7, both stayed as they were.

## When the file will not open

**The program reports an error.** The file may be damaged or may not be JSON at all. Open it in a text editor. If the first character is `<`, you probably saved a web page, often a login or error page. For anything else, the [JSON Validator](/json-validator) shows the line of the first mistake, and [Fix invalid JSON](/guides/fix-invalid-json) lists the common ones.

**Each line is a separate `{…}`.** That is [JSON Lines](/guides/json-lines), a format for logs and exports, often named `.jsonl`. Firefox can show it. Our [JSON Viewer](/json-viewer) shows the records as one list. Many other JSON tools expect one document.

**The page freezes.** The file is too big for that program. Our viewer takes files up to 10 MiB. For larger ones, use `jq` to pull out the part you need.

**You see random symbols.** The file is compressed or is not text. A name ending in `.json.gz` has to be unpacked first.

JSON is data and does not run by itself. A file can still hold private information, such as a sign-in token, so look before you share it.

## References

- [RFC 8259: the JSON format](https://www.rfc-editor.org/rfc/rfc8259)
- [Firefox: JSON viewer](https://source.firefox.dev/docs/devtools-user/json_viewer/index.html)
- [Microsoft Edge: view formatted JSON](https://learn.microsoft.com/microsoft-edge/web-platform/json-viewer)
- [Microsoft: the JSON connector in Power Query](https://learn.microsoft.com/power-query/connectors/json)
