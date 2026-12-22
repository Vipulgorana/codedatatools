---
title: Privacy Policy
description: 'What CodeDataTools can and cannot see: your input is not uploaded, a few settings stay in your browser, and Cloudflare serves the pages.'
lead: When you paste a config file into JSON Formatter, our host can see that someone loaded the page. Nobody here can see the config file. Most of this policy is about that difference.
dateModified: 2026-12-22
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## What you put in a tool

JSON Formatter, JWT Decoder, Text Diff and the rest are JavaScript that runs in your tab. Once the page has loaded, the work happens on your machine. **Your input is not uploaded to our servers.** There is no upload step, and nothing at our end that could take one: the site is a folder of static files with no application behind it.

Files work the same way. Open an 8 MB export and your browser reads it from disk into memory. Bigger inputs go to a background thread in the same browser, so the page doesn't freeze. Close the tab and the text is gone. We don't autosave it, which also means we can't get it back for you.

Passwords, UUIDs and random strings come from your browser's own random number generator. We never see them, and the site keeps no history of them.

There are two gaps we can't close. A browser extension with permission to read this site can read the editor like any other page. And whatever you copy sits on your clipboard until something replaces it, so think twice before copying a live token on a shared computer.

## See for yourself

Open your browser's developer tools, switch to the Network tab, clear the list and run a tool. You may see the page fetch another of its own scripts. You won't see a request with your text in it.

Every page also arrives with a header that includes these rules:

<pre>
Content-Security-Policy: default-src 'self'; script-src 'self'; connect-src 'self'
</pre>

In plain terms, your browser will only run scripts that come from this site, and will refuse if one of them tries to connect anywhere else. Another company's ad or tracking script can't load unless we change that line, and you can read it in the same Network tab.

## What stays in your browser

The site remembers a few things so that you don't have to set them again. They live in your browser's local storage, and the site doesn't send them to us. This is the full list, with the values as they are really stored:

| Key | Example | What it's for |
|---|---|---|
| `cdt:theme` | `dark` | The theme you picked. Absent if you follow your system |
| `cdt:favorites` | `{"v":1,"ids":["json-diff"]}` | Tools you starred |
| `cdt:recent` | `{"v":1,"items":[{"id":"json-diff","t":1766400000000}]}` | The last 10 tools you opened, and when |
| `cdt:directory` | `{"v":1,"view":"list"}` | Grid or list on the All Tools page |
| `cdt:ws:` + tool | `true` | Whether that tool runs as you type |

It records that you opened JSON Diff, never what you compared. Still, anyone who uses the same browser after you can see the list. It has no expiry date, so clear it if that bothers you.

<div data-stored-here hidden></div>

## What Cloudflare sees

The pages are served by Cloudflare, which sees what any web host sees: your IP address, your browser's name and version, the page you asked for and the time. Your input is never part of a page address, so it isn't in there.

What reaches us is a dashboard with request counts, countries and error rates. Blocked traffic is the exception. When Cloudflare stops a request that looks like an attack, we can look up that request, including its IP address.

We set no cookies. Cloudflare may set one, such as `cf_clearance` or `__cf_bm`, if it suspects a bot and wants to remember that you passed its check ([its cookie list](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/)). It may also ask your browser to report failed connections, so that outages get noticed ([how that works](https://developers.cloudflare.com/network-error-logging/)).

Cloudflare has data centres around the world, so your request may be handled outside your country. How long it keeps its records is covered in [its own privacy policy](https://www.cloudflare.com/privacypolicy/).

## If you email us

Write to [support@codedatatools.com](mailto:support@codedatatools.com) and we have your address and whatever you wrote, stored with our email provider. We use it to reply and to fix what you told us about, and we keep it only as long as that takes. Ask us to delete the conversation sooner and we will.

Please don't attach the real file. A made-up sample that breaks in the same way is more useful to us and safer for you.

## Ads, analytics and selling data

The site has no Google Analytics, ad network, share buttons or session recording. We don't sell personal data. We hand it over only if the law makes us.

The tools are free, and one day ads may pay for them. We may also want to count visitors. If either happens, this page will change first and will name the companies involved.

## Your rights

India's Digital Personal Data Protection Act, the GDPR in Europe and the UK, and several US state laws each give people a slightly different set of rights over their data. Rather than have you work out which one covers you, we'll treat the main ones as open to everybody: ask what we hold about you, and have it corrected or deleted. You can also object to how we use it, or name someone to act for you.

In practice this means your emails, because there are no accounts and we hold nothing else that we could match to you. We may ask you to confirm that the address is yours. If our answer doesn't satisfy you, you can complain to the data protection authority where you live.

For anyone who needs the legal basis: it is legitimate interest, meaning keeping the site running and answering people who write to us.

## Children

These are tools for people who work with data. They aren't aimed at children, and we don't knowingly collect anything from them. If a child has emailed us, tell us and we'll delete the message.

## Who is responsible

Vipul G runs CodeDataTools from India and is responsible for the personal data described here. Questions, requests and complaints all go to [support@codedatatools.com](mailto:support@codedatatools.com). When this policy changes, so does the date at the top.
