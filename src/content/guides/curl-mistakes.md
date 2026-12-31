---
title: 'Common curl mistakes: JSON, quotes, redirects'
description: Why the server says 415 or gets an empty body although your curl command looks right. Each case with what the server really received.
topic: time
datePublished: 2026-12-24
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds:
  - curl-converter
  - url-encoder
  - json-formatter
  - http-status-codes
---

When an API refuses a request that looks right, the server usually got something else than you typed. We sent each command below to a small server that prints what arrives. We used curl 8.5 and Bash. The most common mistake comes first.

To see the method, the headers and the body of your own command at a glance, paste it into the [cURL Converter](/curl-converter), which writes them out as code.

## `-d` sends a form, not JSON

```text
$ curl http://localhost:7100 -d '{"a": 1}'
POST / type=application/x-www-form-urlencoded body={"a": 1}
```

The body is JSON, but the header says that it is a form. Many frameworks then ignore the body or answer `415 Unsupported Media Type`. Since version 7.82, curl has an option that sets the right headers:

```sh
curl http://localhost:7100 --json '{"a": 1}'
```

With an older curl, add `-H 'Content-Type: application/json'`. You don't need `-X POST`, because `-d` and `--json` switch to POST by themselves.

## Quotes change the body before curl sees it

The shell reads your command first. This is what was left of some bodies:

| You type | The server gets |
| --- | --- |
| `-d '{"price": "$5"}'` | `{"price": "$5"}` |
| `-d "{\"price\": \"$5\"}"` | `{"price": ""}` |
| `-d "{"name": "Mia"}"` | `{name: Mia}` |

In double quotes, the shell replaces `$5` with a variable that is empty, and inner quotes disappear unless each has a backslash. So put JSON into single quotes.

An apostrophe in the text ends a single quote. The surest way around all of this is a file:

```sh
curl https://api.example.com/orders --json @order.json
```

In the Windows command prompt, single quotes have no meaning at all. Use a file there, too.

## `-d @file` removes line breaks

A file with two lines arrived as `line1line2`. The option `-d` leaves out all line breaks when it reads a file. That doesn't matter for JSON, but it ruins CSV, plain text and [JSON Lines](/guides/json-lines). `--data-binary @file` sends every byte as it is.

## `&` and spaces in the address

Without quotes, `curl http://localhost:7100/s?q=tea&limit=2` asked only for `/s?q=tea`. The `&` tells the shell to run the command in the background, and `limit=2` became a variable. Always put the address in quotes.

A space inside the quotes is refused by curl with "Malformed input to a URL function". Let curl do the encoding:

```sh
curl -G https://api.example.com/search --data-urlencode 'q=winter boots & more'
```

`-G` moves the data into the address. The server got `/search?q=winter+boots+%26+more`. Braces have a meaning for curl itself: `f={a,b}` in the address made it send two requests, one with `f=a` and one with `f=b`. Add `-g` to send them as they are.

## A redirect can lose the body

By default, curl does not follow a redirect and prints an empty answer. With `-L` it follows, but look at what happens to a POST:

| Answer of the server | `-L` | `-L -X POST` |
| --- | --- | --- |
| 301, 302, 303 | GET without a body | POST without a body |
| 307, 308 | POST with the body | POST with the body |

The first column is how browsers do it too. The second is a trap: `-X POST` forces the method for every step, and the server at the new address gets a POST with nothing in it. Leave out `-X POST`. Often the redirect only goes from `http` to `https` or adds a slash at the end, so use the final address from the start.

## A script goes on after an error

curl answers with exit code 0 when the server says 404 or 500, since the transfer itself worked. In a script or a CI job, use this:

```sh
curl --fail-with-body --silent --show-error https://api.example.com/health
```

It returns 22 for an error and still prints the message of the server. The older `-f` hides that message.

## See what was really sent

`curl -v` prints the request with all its headers. Lines that start with `>` were sent and lines with `<` came back. Remove the `Authorization` line before you post the output anywhere.

When the command works, the [cURL Converter](/curl-converter) turns it into JavaScript, Python, PHP, Go or C#.

## References

- [curl manual](https://curl.se/docs/manpage.html)
- [Everything curl: POST](https://everything.curl.dev/http/post/)
- [RFC 9110: redirects](https://datatracker.ietf.org/doc/html/rfc9110#section-15.4)
