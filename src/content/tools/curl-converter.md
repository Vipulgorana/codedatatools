---
headings:
  definition: Where the curl command comes from
  steps: How to turn curl into code
  examples: A POST with JSON and a search with a login
  options: The five languages
showExampleSizes: false
definition: |-
  API documentation is full of curl commands, and the network panel of every browser has a Copy as cURL entry. Both show a request that works. Your program needs the same request in its own language.

  Paste the command to get it. The code uses what most projects already have, such as fetch in JavaScript or the requests package in Python.
steps:
  - Paste the command. Line breaks with a backslash, a caret (Windows) or a backtick (PowerShell) are understood.
  - Choose a language under Convert to.
  - Read the notes. They name every option that has no equivalent in the code.
  - Copy the code, and replace tokens and passwords with variables before you commit it.
examples:
  - title: Create an order
    input: |-
      curl -X POST https://api.example.com/v1/orders \
        -H 'Authorization: Bearer YOUR_TOKEN' \
        -H 'Content-Type: application/json' \
        -d '{"sku": "A-204", "quantity": 3}'
    note: 'The JSON body becomes an object that you can edit, instead of one long string.'
  - title: Search with a user name and password
    input: curl -G https://api.example.com/search --data-urlencode "q=winter boots" -d limit=20 -u reader:secret
    note: 'The -G option moves the data into the address. The login becomes an Authorization header.'
options:
  - name: Convert to
    description: JavaScript with fetch, Python with requests, PHP with its cURL functions, Go with net/http, or C# with HttpClient.
errorReference:
  - code: CURL_NOT_A_COMMAND
    description: The text does not start with curl.
  - code: CURL_UNCLOSED_QUOTE
    description: A quote is opened and never closed, often because the end of the command was not copied.
  - code: CURL_NO_URL
    description: The command has options but no address.
  - code: CURL_NO_VALUE
    description: An option such as -H stands at the end without its value.
  - code: CURL_OPTION_IGNORED
    description: 'Warning. The option is missing from the code, for example a proxy or a client certificate.'
  - code: CURL_SEVERAL_URLS
    description: 'Warning. curl would call several addresses, and the code calls only the first.'
  - code: CURL_BROWSER_HEADER
    description: 'Info. Browsers do not let a page set these headers. In Node.js they work.'
  - code: CURL_REDIRECTS
    description: 'Info. Python does not follow redirects for HEAD requests unless you ask for it.'
  - code: INPUT_TOO_LARGE
    description: The command is longer than 1 MiB.
faq:
  - question: Is the request sent when I paste a command?
    answer: 'No. The command is only read as text, and nothing calls the address in it.'
  - question: Does it work with Copy as cURL from Chrome or Firefox?
    answer: 'Yes, both the bash and the Windows version. Such a command carries your cookies, so treat the copied text like a password.'
  - question: Do I need Content-Type for JSON?
    answer: 'Yes. With -d alone, curl says that the body is a form, and the code does the same. Add the header application/json to the command.'
  - question: Which options are supported?
    answer: 'Method, headers, all kinds of data and form fields, files, user and password, cookies as text, user agent, referer, redirects, compression, time limits and -k. Options that only change what curl prints, such as -v, are left out without a note.'
relatedGuideIds: [curl-mistakes]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Fix these before you ship the code

The result copies the request faithfully, including things that are fine in a terminal and not in a program.

- **Secrets.** Move tokens out of the source, into an environment variable or a secret store.
- **Copied browser headers.** A command from the network panel has twenty headers, and an API rarely needs more than three. Delete them one at a time and see what still works.
- **Errors.** The code prints the status and the body. Decide what should happen on a 404 or when the server doesn't answer.
- **`-k`.** This turns off the certificate check. It helps with a test server on your own machine, and is a hole anywhere else.

## cURL converter troubleshooting

**The code works in Node.js but not in the browser.** The other site has to allow your page through CORS. curl and Node.js don't check that, browsers do. Call the API from your own server instead.

**The server answers 400, but curl works.** Look at the quotes in the command. In the Windows command prompt, single quotes are ordinary characters, so a body in single quotes arrives with them.

**A `$` was changed or is missing.** In double quotes, a terminal replaces `$NAME` by a variable. The converter can't know its value and leaves the text as it is.

**A file is not found.** Paths such as `@portrait.jpg` are relative to the folder in which the program runs.

If the body is hard to read, lay it out with the [JSON Formatter](/json-formatter) first. The [URL Decoder](/url-decoder) shows what a long query string says.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `1 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

The command stays in your browser and is not sent to our servers or to the API. One command is converted at a time.
