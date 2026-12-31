---
headings:
  definition: 'What the number in an error means'
  steps: 'Look up a status code'
  examples: 'A broken gateway and a family'
  options: 'Search and filters'
showExampleSizes: false
definition: |-
  Every HTTP response starts with a three digit code. The first digit gives the family: 2 for success, 3 for redirects, 4 for a problem with the request and 5 for a problem on the server.
steps:
  - 'Type the code, or a word such as timeout.'
  - 'Or use a filter for one family.'
  - 'Read what it means and what to try.'
examples:
  - title: 'A site behind a proxy is down'
    input: '502'
    note: 'The proxy is running, the program behind it is not answering properly.'
  - title: 'Choosing a redirect'
    input: 'redirect'
    note: '308 keeps the method, which matters for forms and APIs.'
options:
  - name: 'Find a code or a word'
    description: 'Numbers match from the start, so 40 lists 400 to 409.'
  - name: 'Filters'
    description: 'Show one family at a time.'
errorReference:
  - code: STATUS_NOT_FOUND
    description: 'No code fits the search.'
faq:
  - question: 'What is the difference between 401 and 403?'
    answer: '401 means the server does not know who you are. 403 means it does, and the answer is still no.'
  - question: 'Are 520 to 526 real codes?'
    answer: 'Cloudflare uses them for trouble between its network and your server. They are marked as not standard.'
  - question: 'Which redirect keeps search rankings?'
    answer: 'Search engines treat 301 and 308 as permanent moves.'
relatedGuideIds: [curl-mistakes]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Picking a code for an API

Use 201 after creating something, 204 when there is nothing to return, 409 for a conflict with the current state and 422 when the content is understood but wrong.

## Status troubleshooting

**A browser keeps redirecting.** Permanent redirects are cached. Test in a private window after you fix the rule.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The list is part of the page. What you search for stays in your browser.
