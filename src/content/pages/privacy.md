---
title: Privacy Policy
description: 'How CodeDataTools handles data: tools process your input in the browser, a few preferences stay on your device, and Cloudflare hosts the site.'
lead: CodeDataTools processes your input directly in your browser. Text and files that you enter into a tool are not uploaded to our servers. Our hosting provider, Cloudflare, processes limited technical information when you visit, such as your IP address and the page you request.
dateModified: 2026-12-22
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## <span id="what-you-put-in-a-tool"></span>How we process your data

Every tool runs as JavaScript in your browser. If you format a configuration file in [JSON Formatter](/json-formatter), Cloudflare receives a request for the page, but not the contents of the file. **Your input is not uploaded to our servers.** The site consists of static files and has no server-side application that processes tool input.

- **Files:** when you select a file, the browser reads it from your device into memory.
- **Large inputs:** many tools process larger inputs in a Web Worker, which is a background thread in the same browser. This helps to keep the page responsive.
- **Generated values:** passwords, UUIDs and random strings are created with your browser's cryptographic random number generator. We do not receive them, and the site does not keep a history of them.
- **Copies and downloads:** tools read your clipboard only when you use a paste command, and write to it only when you use a copy command. Downloads are created in the browser.

The site does not save your input or output, so we cannot recover it. Some copies are outside our control:

- Browser extensions with access to this site can read what is on the page, including input and output.
- Copied text can stay on the clipboard, in clipboard history or on devices that share a clipboard.
- Downloaded files stay on your device until you delete them.
- Your browser or operating system may keep page data in memory or on disk, for example to restore a tab.

## <span id="see-for-yourself"></span>How to verify local processing

You can inspect the requests that a tool makes:

1. Open your browser's developer tools.
2. Select the **Network** panel.
3. Clear the existing requests.
4. Run a tool with fictional sample data.
5. Inspect each new request, including its address and payload.

You may see requests for the site's own files, such as a script, a worker or the search index. None of them should contain your sample data.

Each page is also served with a Content Security Policy (CSP), a response header that restricts what the page can load. It includes these directives:

<pre>
Content-Security-Policy: default-src 'self'; script-src 'self'; connect-src 'self'
</pre>

These directives tell the browser to run scripts only from this site and to block scripts on the page from connecting to other sites. They do not restrict requests to this site, so the header alone does not prove that input stays in the browser. It is an additional control alongside local processing, and the Network panel lets you check both.

## <span id="what-stays-in-your-browser"></span>Browser storage and preferences

The site stores a small number of preferences in your browser's local storage. It does not send them to us, and none of them contains tool input or output. These are all the keys it uses:

<div class="cdt-table-scroll" role="region" aria-label="Browser storage keys" tabindex="0">

| Key | Purpose | Example value | To remove it |
|---|---|---|---|
| `cdt:theme` | Your light or dark theme choice | `dark` | Set the theme to System |
| `cdt:favorites` | Up to 100 tools you marked as favorites | `{"v":1,"ids":["json-diff"]}` | Select **Clear favorites** on the [homepage](/) |
| `cdt:recent` | The last 10 tools you opened, with the time of each visit | `{"v":1,"items":[{"id":"json-diff","t":1766400000000}]}` | Select **Clear history** on the [homepage](/) |
| `cdt:directory` | Grid or list view on the [All Tools](/tools) page | `{"v":1,"view":"list"}` | Use the button below |
| `cdt:ws:` and the tool ID, such as `json-diff` | Whether that tool processes input automatically | `true` | Use the button below |

</div>

These entries have no expiry date. They remain until you remove them, or until your browser clears them. The recent tools list records which tools you opened and when, but not what you entered. Other people who use the same browser profile can see it.

To remove everything, use the button below or clear the site data for codedatatools.com in your browser settings. Clearing the data resets your theme, favorites, history and tool settings.

<div data-stored-here hidden></div>

The site does not use session storage, IndexedDB, Cache Storage or a service worker. Your browser may cache the site's own files in the usual way.

## <span id="what-cloudflare-sees"></span>Hosting and security

[Cloudflare](https://www.cloudflare.com/) hosts and protects the site. The information involved falls into three groups:

- **Processed by Cloudflare:** your IP address, browser and request information, the page or file requested, and the time of the request. Cloudflare needs this information to deliver pages and to detect abuse. Tool input is not part of these requests.
- **Available to us in summary:** traffic statistics, such as request counts, countries and error rates.
- **Available to us for security monitoring:** records of security events and samples of individual requests. These can include an IP address, country, browser and requested page. Their purpose is to protect the site and to investigate technical problems.

Cloudflare's documentation states that [security events](https://developers.cloudflare.com/waf/analytics/security-events/) are available to site operators for up to 31 days. The site itself does not record visits.

### Cookies

CodeDataTools does not set cookies. Cloudflare may set the following security cookies, depending on which of its protections are active:

- `__cf_bm` helps Cloudflare's bot protection to identify automated traffic. It expires after 30 minutes of inactivity.
- `cf_clearance` records that your browser passed a Cloudflare security challenge, so that the challenge is not repeated on every request.

Cloudflare describes both in its [cookie documentation](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/).

### Error reports and international processing

Cloudflare may ask your browser to report failed connections to this site. The browser sends these reports directly to Cloudflare. They describe the failed request, such as its address and the type of error, as explained in Cloudflare's [Network Error Logging documentation](https://developers.cloudflare.com/network-error-logging/).

Cloudflare operates a global network, so your request may be processed outside your country. See [Cloudflare's privacy policy](https://www.cloudflare.com/privacypolicy/) for its transfer and retention practices.

## <span id="if-you-email-us"></span>Support communications

If you email [support@codedatatools.com](mailto:support@codedatatools.com) or [security@codedatatools.com](mailto:security@codedatatools.com), we receive your email address, your message and any attachments. Cloudflare forwards messages sent to these addresses to our mailbox, where our email provider stores them.

We use this information to reply, to investigate the issue and to fix it. We keep it only for as long as that requires. You can ask us to delete the conversation sooner by writing to [support@codedatatools.com](mailto:support@codedatatools.com).

Send a fictional or redacted example that shows the same problem. Do not send production files, passwords, tokens or customer data.

## <span id="ads-analytics-and-selling-data"></span>Advertising and analytics

The site does not currently include advertising, analytics scripts, tracking pixels, session recording or embedded social media widgets. It does not load scripts from other companies.

Tool pages have a **Share** button. It shares only the public address of the tool page, never your input or output. If your browser supports sharing, the button opens the device's share menu, and the app you choose receives the address. Otherwise, the address is copied to your clipboard.

We do not sell personal data. We disclose it only to the service providers described in this policy, or where the law requires it.

We will update this policy before we introduce advertising, analytics or any other material change to how data is processed. The update will name the companies involved.

## <span id="your-rights"></span>Your privacy rights

The personal data available to us consists of support emails and the security records described above. There are no user accounts.

Privacy laws differ between countries, and your statutory rights depend on where you live and which law applies. As a voluntary commitment, we accept the following requests from anyone, in any country. You can ask us to:

- confirm what personal data we hold about you, and provide a copy;
- correct or delete it;
- stop using it for a particular purpose, if you object to that use;
- deal with a person you have nominated to act for you.

Send your request to [support@codedatatools.com](mailto:support@codedatatools.com). We may ask you to confirm that an email address is yours. We may be unable to match a security record to you, because an IP address can be shared or can change.

This commitment does not limit any right the law gives you. If you are not satisfied with our response, you can complain to the data protection authority where you live.

### Legal basis

Where the GDPR or the UK GDPR applies, we rely on legitimate interests: operating and protecting the site, and responding to people who contact us. Other laws, including India's Digital Personal Data Protection Act, define their own grounds for processing.

## <span id="children"></span>Children's privacy

The site is intended for people who work with code and data. It is not directed at children, and we do not knowingly collect personal data from them. If a child has sent us an email, contact us and we will delete it.

## <span id="who-is-responsible"></span>Operator and contact information

CodeDataTools (codedatatools.com) is operated by Vipul G, an individual based in India, who is responsible for the personal data described in this policy.

- **Privacy questions, requests and complaints:** [support@codedatatools.com](mailto:support@codedatatools.com)
- **Security reports:** [security@codedatatools.com](mailto:security@codedatatools.com)

The date at the top of this page shows when the current version took effect. The [Terms of Use](/terms) cover the use of the site, and the [About](/about) and [Contact](/contact) pages have more information.
