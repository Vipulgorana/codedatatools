---
title: How to check a site does not upload your file
description: Open your browser's network panel, add a file and read what was sent. What to look for, what you can ignore and what the test cannot show.
topic: security
datePublished: 2026-12-31
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-31
relatedToolIds:
  - image-compressor
  - compress-pdf
  - remove-image-metadata
---

"Your files stay on your device" is easy to write on a page. Your browser can show you whether it is true, in about two minutes and with nothing to install.

## Watch the network panel

1. Open the site's tool page. In Chrome, Edge or Firefox, press `F12`, or `Cmd` + `Option` + `I` on a Mac, and choose **Network**.
2. Clear the list, so that only new requests show.
3. Add a test file and let the tool finish. Then download the result.
4. Read the requests that appeared.

Use a file you would not mind losing, because at this point you don't know yet what the site does.

## What the requests mean

| You see | It means |
| --- | --- |
| `GET` for a `.js` or `.wasm` file | The page is loading its own code |
| An address that starts with `blob:` | A file held in your browser's memory, not sent anywhere |
| `POST` or `PUT` with a size close to your file | The file was very likely uploaded |
| Requests to another company's address | Ads or analytics. Open one and look at what it carries |

Click a `POST` request and look at its payload to see what was in it.

## Try it without a connection

Load the page, then switch off your network and use the tool again. If the work still finishes, it was done on your device. Some tools fetch a part of their code the first time you use them, so run them once before you disconnect.

This shows where the work can happen. It does not prove that nothing is sent later, so keep the network panel as the main test.

## What we found on our own tool

On 31 December 2026 we added a picture to our [Image Compressor](/image-compressor) with the panel open and without accepting analytics. The requests were a script of the site and `blob:` addresses, and none carried the file.

This site uses Google Analytics if you accept it. You would then see requests to Google. They count visits and do not include your files. The [privacy policy](/privacy) says what is collected.

The same check works on [Compress PDF](/compress-pdf) and [Remove Image Metadata](/remove-image-metadata), or on any other site.

## What the test cannot show

It covers the visit you watched. A site can change tomorrow, and a browser extension can read a page by itself. For a file that must never be sent anywhere, use a program that works offline.

## References

- [Chrome DevTools: Network features reference](https://developer.chrome.com/docs/devtools/network/reference)
- [Firefox: Network Monitor](https://firefox-source-docs.mozilla.org/devtools-user/network_monitor/)
