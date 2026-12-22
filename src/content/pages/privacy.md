---
title: Privacy Policy
description: 'How CodeDataTools handles your data: tools run in your browser, input is not uploaded, and only a few preferences are saved locally.'
lead: The tools on this site work on your text without sending it to us. This page explains how that works, what your browser remembers, what our hosting provider sees, and how you can check it yourself.
highlights:
  heading: The short version
  items:
    - icon: terminal
      title: Tools run in your browser
      text: Text you paste and files you open are processed on your device. They are not uploaded to our servers.
    - icon: tune
      title: Only preferences are saved
      text: Your theme, favorites and recently used tools are kept in your browser. Your input and results are not.
    - icon: info
      title: No ads or tracking scripts
      text: There are no analytics scripts, advertising or social media buttons on the site today.
    - icon: database
      title: One hosting provider
      text: Cloudflare delivers the site, so it sees ordinary connection details such as your IP address.
contents: true
dateModified: 2026-12-22
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Who we are

CodeDataTools (codedatatools.com) is run by Vipul G ("we"), an individual based in India. Vipul G decides how personal data is handled on this site. For any privacy question, email [support@codedatatools.com](mailto:support@codedatatools.com).

This policy covers the website and the emails you send us. It does not cover other sites that we link to.

## What happens to your input

When you use a tool, code that your browser has already downloaded does the work. Large inputs may be handed to a background worker, which is also part of your browser. **Your input is not uploaded to our servers.** That covers:

- text you type or paste
- files you open or drop into a tool
- results you copy or download
- passwords, UUIDs and random strings that you generate

Input and results are held in memory while the page is open. We do not save them in your browser, and we do not put them in page addresses. Because we never receive your input, we cannot read it, share it, sell it or use it to train AI models.

Some things are outside our control. A browser extension with access to this site can read what is on the page. Text you copy goes to your clipboard, where other apps may be able to read it. On a shared computer, clear the tool and your clipboard, and delete downloaded files, when you finish.

## Check it yourself

You do not have to take our word for it:

1. Open a tool, then open your browser's developer tools and choose the Network tab.
2. Paste some sample text and run the tool.
3. Look through the requests. You may see the page load its own scripts, styles or fonts, but none of the requests contains your text.

The site also sends your browser a rule, called a Content Security Policy, that only lets page scripts connect to this site and not to other companies' servers. Our automated tests check that sample input stays out of network requests and browser storage.

## What your browser remembers

The site saves a few preferences in your browser's local storage. They stay in that browser, and the site does not send them to us.

| Name | What it holds | Why |
|---|---|---|
| `cdt:theme` | Light, dark or system theme | To show the theme you chose |
| `cdt:favorites` | Tools you marked as favorites | To list them on the homepage |
| `cdt:recent` | Up to 10 tools you opened recently, with the time of each visit | To help you get back to them |
| `cdt:directory` | Grid or list view | To keep your view of the All Tools page |
| `cdt:ws:` and a tool name | Whether that tool runs automatically | To keep your setting for that tool |

These entries have no expiry date. You can clear favorites and recent tools on the homepage, or remove everything by clearing this site's data in your browser settings. Anyone who uses the same browser profile can see them.

## Cookies

The site sets no cookies of its own. If Cloudflare needs to tell a person from an automated visitor, it may set a security cookie such as `cf_clearance` or `__cf_bm`. These protect the site and are not used for advertising. Cloudflare describes them in its [cookie documentation](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/).

## What our hosting provider sees

Every website needs a server to deliver its pages. Ours is run by Cloudflare. When you open a page, your browser sends Cloudflare your IP address, browser details, the address of the page and the time of the request. Page addresses never contain your tool input.

Cloudflare uses this information to deliver the site and protect it from attacks. It shows us visit and error statistics. When it blocks or challenges a suspicious request, it can also show us details of that request, including the IP address. If a connection to the site fails, Cloudflare may ask your browser to send it a [network error report](https://developers.cloudflare.com/network-error-logging/).

Cloudflare operates worldwide, so this data may be processed outside your country. Its [privacy policy](https://www.cloudflare.com/privacypolicy/) explains how it handles data and how long it keeps it.

## If you email us

We receive your email address, your message and anything you attach. We use them to answer you and to fix the problem you describe. Our email provider stores the messages for us.

We keep emails for as long as we need them to deal with your request. You can ask us to delete them sooner. Please do not send passwords, tokens or customer data.

## Why we may use this data

Some laws ask us to name a reason for using personal data. For connection details, it is our legitimate interest in running a working, secure site. For emails, it is our legitimate interest in answering you. If you make a request about your rights, we also use your email to meet our legal duties.

We do not sell or rent personal data, build profiles of visitors or make automated decisions about you. We share personal data only with the providers described above, or when the law requires it.

## Your rights and choices

Depending on where you live, you may have the right to:

- ask what personal data we hold about you and get a copy
- have it corrected, completed or deleted
- object to how we use it, or ask us to limit that use
- name someone to act for you
- complain to your data protection authority

Email [support@codedatatools.com](mailto:support@codedatatools.com) to make a request or a complaint. We may need to check that the request is really from you. There are no accounts, so we usually hold nothing about you beyond the emails you sent us. We cannot see or delete preferences saved in your browser, but you can.

## Children

The site is a set of general tools for working with code, text and data. It is not aimed at children, and we do not knowingly collect their personal data. If you think a child has sent us personal data by email, tell us and we will delete it.

## Changes to this policy

We may add visitor statistics or advertising in the future. If we do, we will update this page first, name the companies involved and explain your choices. The date at the top shows when the policy last changed.
