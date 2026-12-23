---
title: Privacy Policy
description: 'What CodeDataTools does with your data: tools run in your browser, a few preferences stay on your device, and Cloudflare hosts the site.'
lead: The tools on this site run in your browser, and the text and files you use with them are not uploaded to our servers. Cloudflare, which hosts the site, does see some technical information when you visit, such as your IP address and the page you asked for.
dateModified: 2026-12-23
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
---

## <span id="what-you-put-in-a-tool"></span>What you put into a tool

Every tool is JavaScript that runs in your browser. If you format a config file in [JSON Formatter](/json-formatter), Cloudflare gets a request for the page but never sees the file. **Your input is not uploaded to our servers.** The site is a set of static files, and there is no program on our side that could process it.

When you open a file, your browser reads it from your device into memory. Many tools hand larger inputs to a Web Worker, a background thread in the same browser, which helps the page stay responsive. Passwords, UUIDs and random strings are made with your browser's cryptographic random number generator. We don't receive them, and the site keeps no history of them.

Tools read your clipboard only when you use a paste command and write to it only when you use a copy command. Downloads are created in the browser too.

We can't recover your input or output for you, because the site doesn't save either. Other software might, though:

- Browser extensions that have access to this site can read what is on the page.
- Copied text can stay on the clipboard, in clipboard history, or on other devices that share your clipboard.
- Downloaded files stay on your device until you delete them.
- Your browser or operating system may keep page data in memory or on disk, for example to restore a tab.

## <span id="see-for-yourself"></span>How to check this yourself

1. Open your browser's developer tools and go to the **Network** panel.
2. Clear the requests that are already listed.
3. Run a tool with some made-up data.
4. Look at the address and payload of each new request.

You may see the page load its own files, such as a script, a worker or the search index. Your sample data should not be in any of those requests.

Every page also comes with a Content Security Policy (CSP), a response header that limits what the page can load. It includes these directives:

<pre>
Content-Security-Policy: default-src 'self'; script-src 'self'; connect-src 'self'
</pre>

They tell the browser to run scripts only from this site and to stop scripts on the page from connecting to other sites. They don't restrict requests to this site, so the header is not proof on its own that your input stays in the browser. That is what the Network panel is for.

## <span id="what-stays-in-your-browser"></span>What the site stores in your browser

A few preferences are kept in your browser's local storage. They are not sent to us, and none of them contains anything you typed into a tool. This is the full list:

<div class="cdt-table-scroll" role="region" aria-label="Browser storage keys" tabindex="0">

| Key | Purpose | Example value | To remove it |
|---|---|---|---|
| `cdt:theme` | Your light or dark theme choice | `dark` | Set the theme to System |
| `cdt:favorites` | Up to 100 tools you marked as favorites | `{"v":1,"ids":["json-diff"]}` | Select **Clear favorites** on the [homepage](/) |
| `cdt:recent` | The last 10 tools you opened, with the time of each visit | `{"v":1,"items":[{"id":"json-diff","t":1766400000000}]}` | Select **Clear history** on the [homepage](/) |
| `cdt:directory` | Grid or list view on the [All Tools](/tools) page | `{"v":1,"view":"list"}` | Use the button below |
| `cdt:ws:` and the tool ID, such as `json-diff` | Whether that tool processes input automatically | `true` | Use the button below |

</div>

These entries don't expire. They stay until you remove them or your browser clears them. If you share a browser profile, anyone else who uses it can see which tools you opened and when.

The button below removes everything at once. Clearing the site data for codedatatools.com in your browser settings does the same. Either way, your theme, favorites, history and tool settings are reset.

<div data-stored-here hidden></div>

We don't use session storage, IndexedDB, Cache Storage or a service worker. Your browser may still cache the site's own files, as it does for any website.

## What Cloudflare sees

[Cloudflare](https://www.cloudflare.com/) hosts the site and protects it from attacks. To do that it processes your IP address, details about your browser and the request, the page or file you asked for, and the time. What you put into a tool is not part of these requests.

We can see some of this in our Cloudflare account. Most of it is totals: how many requests there were, from which countries, and how many failed. We can also see records of security events and samples of individual requests, and those can include an IP address, country, browser and requested page. We use them to protect the site and to track down technical problems.

According to Cloudflare's documentation, [security events](https://developers.cloudflare.com/waf/analytics/security-events/) are available to site operators for up to 31 days. The site itself does not record visits.

### Cookies

CodeDataTools does not set any cookies. Cloudflare may set two, depending on which of its protections are switched on. `__cf_bm` helps it recognize automated traffic and expires after 30 minutes of inactivity. `cf_clearance` remembers that your browser passed a security challenge, so that you don't get one on every request. Both are described in Cloudflare's [cookie documentation](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/).

### Error reports and other countries

If a connection to this site fails, Cloudflare may ask your browser to report it. The report goes straight to Cloudflare and describes the failed request, including its address and the type of error. Their [Network Error Logging page](https://developers.cloudflare.com/network-error-logging/) has the details.

Cloudflare's network is worldwide, so your request may be handled outside your country. [Its privacy policy](https://www.cloudflare.com/privacypolicy/) covers international transfers and how long data is kept.

## If you email us

When you write to [support@codedatatools.com](mailto:support@codedatatools.com) or [security@codedatatools.com](mailto:security@codedatatools.com), we get your email address, your message and anything you attach. Cloudflare forwards the message to our mailbox, and our email provider stores it there.

We use it to answer you and to look into and fix the problem. We keep it only for as long as that takes. If you want the conversation deleted sooner, ask us at the support address.

Please send a made-up or redacted example, never production files, passwords, tokens or customer data.

## <span id="ads-analytics-and-selling-data"></span>Ads, analytics and sharing

There are currently no ads on the site. There are also no analytics scripts, tracking pixels, session recordings or social media widgets, and no scripts loaded from other companies.

The **Share** button on tool pages passes on the public address of the page and nothing else. Your input and output are not included. If your browser supports sharing, the button opens your device's share menu and the app you pick receives the address. If not, the address is copied to your clipboard.

We do not sell personal data. We disclose it only to the service providers named or described in this policy, or where the law requires it.

If we add advertising or analytics, or make any other significant change to how data is processed, we will update this policy first and name the companies involved.

## Your rights

There are no user accounts, so the only personal data we can get at is what's described above: support emails and Cloudflare's security records.

The rights you have by law depend on where you live. Whatever your country, you can ask us to:

- tell you what personal data we hold about you and send you a copy;
- correct it or delete it;
- stop using it for a particular purpose, if you object to that use;
- deal with someone you have nominated to act for you.

Write to [support@codedatatools.com](mailto:support@codedatatools.com). We may ask you to confirm that an email address is yours. Security records are harder, because an IP address can be shared or can change, and we may not be able to tell which ones are about you.

None of this limits any right the law gives you. If you're not happy with our answer, you can complain to the data protection authority where you live.

### Legal basis

Where the GDPR or the UK GDPR applies, we rely on legitimate interests: running and protecting the site, and replying to people who contact us. Privacy laws in other countries set their own grounds for processing.

## Children

This site is meant for people who work with code and data. It is not aimed at children, and we do not knowingly collect personal data from them. If a child has emailed us, let us know and we will delete the message.

## <span id="who-is-responsible"></span>Contact

CodeDataTools (codedatatools.com) is an independent project, not a registered company. In this policy, "we" and "us" mean its operator, who is responsible for the personal data described here.

Send privacy questions, requests and complaints to [support@codedatatools.com](mailto:support@codedatatools.com), and security reports to [security@codedatatools.com](mailto:security@codedatatools.com).

This version of the policy took effect on the date at the top of the page. The [Terms of Use](/terms) cover the use of the site itself.
