---
headings:
  definition: What does a YAML formatter do?
  steps: How to format YAML online
  examples: YAML formatting examples
  options: Formatting options
definition: |-
  A YAML formatter rewrites a YAML file with consistent indentation, so you can see at a glance which settings belong together. In YAML that matters more than in most formats, because indentation is the structure. Move a line two spaces to the left and it can end up under a different parent.

  Say a Compose file has been edited by three people with three different editors. This tool reads it, writes every level with 2 or 4 spaces and expands inline lists such as [80, 443] to one item per line. Anchors, aliases, multiple documents and most comments are kept.

  If the input has a syntax error, you get the line, the column and a short explanation, and no output. The tool does not guess what you meant, so the correction is yours to make.
steps:
  - Paste YAML into Input YAML, choose Upload for a .yaml or .yml file, or select Sample.
  - Pick 2 spaces or 4 spaces under Indent. The Preserve comments setting is in the Options menu, and on a small screen Indent is there too.
  - Select Format YAML, or press Ctrl+Enter on Windows and Linux or ⌘+Enter on a Mac.
  - If there is an error, use the Jump to line button to go to it. Otherwise read any warnings, then select Copy or Download.
showExampleSizes: false
examples:
  - title: Tidy up a Docker Compose file
    input: |
      services:
          web:
              image: nginx:1.27
              ports: ["8080:80", "8443:443"]
              environment: {TZ: UTC, PORT: "3000"}
              depends_on:
              - api
          api:
              image: node:22-alpine
    note: Formatted with 2 spaces. Four-space levels become two, the inline ports and environment values get a line for each entry, and the api item moves under depends_on. The quotes around the ports stay, so they are still strings.
  - title: Share settings with an anchor and keep the comments
    input: |
      # Log rotation shared by both services
      x-logging: &default-logging
          driver: json-file
          # Rotate before the disk fills up
          options: {max-size: "10m", max-file: "3"}
      services:
          web:
              image: nginx:1.27
              logging: *default-logging   # same as the API
          api:
              image: node:22-alpine
              logging: *default-logging
    note: The settings are written once, after &default-logging, and both services point to them. The formatter leaves those references in place and does not paste in copies. The three comments stay next to the lines they describe.
  - title: Two Kubernetes documents and a multiline string
    input: |
      apiVersion: v1
      kind: ConfigMap
      metadata:
          name: web-config
      data:
          nginx.conf: |
              server {
                  listen 80;
              }
      ---
      apiVersion: v1
      kind: Service
      metadata:
          name: web
      spec:
          selector: {app: web}
          ports: [{port: 80, targetPort: 8080}]
    note: The first document gets its own --- line because the file has more than one. The nginx.conf text sits at a different depth, but the string itself is unchanged, including the extra spaces before listen.
options:
  - name: 'Indent: 2 spaces (default)'
    description: Works for any file and is what most Kubernetes, Compose and GitHub Actions examples use.
  - name: 'Indent: 4 spaces'
    description: Useful when a project already uses 4 spaces for its settings files. Do not use it for files with lists of objects, such as Kubernetes containers or GitHub Actions steps. If a list item has more than one key, the 4-space output is currently not valid YAML.
  - name: 'Preserve # comments (on by default)'
    description: 'Keeps most comments. When it is off, every comment is removed and the values stay the same. A line starting with # inside a multiline string is text, so it stays either way.'
  - name: Auto-process on input (off by default)
    description: Formats shortly after you stop typing, for input up to 256 KiB. Larger input waits for the Format YAML button. Your browser remembers whether this is on.
errorReference:
  - code: YAML_EMPTY_INPUT
    description: 'The input is empty or has only spaces and line breaks.'
  - code: YAML_TAB_INDENT
    description: 'A line is indented with a tab. Use spaces.'
  - code: YAML_BAD_INDENT
    description: 'A line is indented further than the entries around it allow. Values that continue on the next line without | or > are also reported here, although YAML allows them.'
  - code: YAML_UNCLOSED_STRING
    description: 'A quoted value has no closing quote on the same line. YAML lets quoted text continue on the next line, but this tool does not support that.'
  - code: YAML_UNCLOSED_FLOW
    description: 'An inline list or mapping has no closing bracket, or a comma is missing between two entries.'
  - code: YAML_INVALID_ESCAPE
    description: 'A double-quoted value has a backslash sequence that YAML does not define, such as "\d". Use single quotes or write "\\d".'
  - code: YAML_UNSUPPORTED_TAG
    description: 'The tag is not one of !!null, !!bool, !!int, !!float, !!str, !!seq and !!map. Application tags such as !Ref, !vault and !!python/object are refused and never executed.'
  - code: YAML_ALIAS_LIMIT_EXCEEDED
    description: 'One document follows more than 100 aliases, or more than 200,000 values once aliases are followed. The limit stops small files that expand to an enormous size, known as a "billion laughs" attack. It belongs to this tool, not to YAML.'
  - code: YAML_CIRCULAR_ALIAS
    description: 'An alias points to a value that contains the alias itself. YAML can represent this, but this tool refuses it.'
  - code: YAML_UNKNOWN_ALIAS
    description: 'An alias such as *name has no matching &name earlier in the same document.'
  - code: YAML_DUPLICATE_KEY
    description: 'Warning. The same key appears twice in a mapping. Both lines are kept in the output.'
  - code: INPUT_TOO_LARGE
    description: 'The input is larger than 2 MiB.'
  - code: INPUT_INVALID_UTF8
    description: 'The uploaded file is not UTF-8 text. Save it as UTF-8 and upload it again.'
  - code: INPUT_TOO_DEEP
    description: 'The nesting is deeper than 250 levels.'
  - code: INPUT_TOO_COMPLEX
    description: 'The input has more than 100,000 values and collections.'
  - code: YAML_SYNTAX_ERROR
    description: 'The structure is not valid, for example a colon followed by a space in an unquoted value, or text after a closing quote.'
  - code: YAML_INVALID_ANCHOR
    description: 'An & at the start of a value has no name directly after it.'
  - code: YAML_INVALID_ALIAS
    description: 'A * at the start of a value has no name directly after it. Quote the value if you meant the character itself.'
  - code: YAML_INVALID_TAG
    description: 'Reserved for a malformed tag. In practice you will see YAML_UNSUPPORTED_TAG.'
  - code: YAML_EOF
    description: 'Reserved for input that stops where a value is expected.'
faq:
  - question: Is it safe to format YAML online here?
    answer: 'Your YAML is processed in your browser and is not uploaded to our servers, and the site does not save it. Browser extensions, clipboard history and anyone who uses your device are outside our control, so replace passwords and tokens with dummy values before you paste a file.'
  - question: Can this tool fix YAML indentation automatically?
    answer: 'It makes valid indentation consistent, but it does not repair broken indentation. A misplaced line could belong to either of two parents, and only you know which. The error message shows where to look. A line in the wrong place can also be valid YAML, and then no formatter will notice it.'
  - question: Should I use two or four spaces in YAML?
    answer: 'Both are valid. YAML asks only that entries of the same mapping or list line up and that nested ones are indented further. Two spaces are common, partly because nested files stay narrower. In this tool, choose 2 spaces for any file that has lists of objects.'
  - question: Can I format YAML without removing comments?
    answer: 'Mostly. Comments at the top of the file and at the end of a line with a value are kept. Some comments on their own line are lost, for example one between two services in a Compose file. Compare the output with your original before you replace it.'
  - question: Does it validate Kubernetes or Docker Compose files?
    answer: 'No. It checks YAML syntax only. A manifest with a misspelled field or an image that does not exist can format without an error. Use kubectl apply --dry-run=server for Kubernetes and docker compose config for Compose.'
  - question: Can I format several YAML documents in one file?
    answer: 'Yes. Separate them with a line that contains only three hyphens. Each document is formatted on its own and the order stays the same. If the first one has no --- line, it gets one. A closing ... line is kept but never added.'
  - question: Why are yes, no, on and off treated as strings?
    answer: 'In the YAML 1.2 Core Schema only true and false are booleans, also written True, TRUE, False or FALSE. Parsers that follow YAML 1.1, such as PyYAML, also read yes, no, on and off as booleans. The formatter leaves these words as you wrote them. Quote them if you mean text.'
  - question: Can formatting change the meaning of my YAML?
    answer: 'It should not, and for ordinary settings files the values stay the same. There are exceptions, including the 4-space setting with lists of objects, anchors on list items, and comments inside brackets. They are listed under "What to check before you replace a file".'
  - question: What is the difference between YAML and YML?
    answer: 'Only the file extension. Both .yaml and .yml hold the same format, and RFC 9512 names .yaml as the preferred one. Some programs look for one exact name, so check their documentation before renaming a file.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common YAML errors and troubleshooting

Formatting stops at the first error, so fix it and run the tool again. An error in a long value may be reported at the line where that value starts.

### How to fix YAML indentation errors

Entries that belong together must start in the same column. Here `port` is indented further than `host`, but `host` already has a value and can't have children:

<pre tabindex="0"><code>server:
  host: localhost
    port: 8080</code></pre>

The message is "Unexpected indentation inside YAML mapping". Line up the two keys yourself:

<pre tabindex="0"><code>server:
  host: localhost
  port: 8080</code></pre>

Had `port` been moved all the way to the left, the file would be valid but `port` would no longer be part of `server`. When a file parses and still behaves strangely, [convert it to JSON](/yaml-to-json) and check where each value ended up.

### Why tabs cause YAML parsing errors

YAML does not allow tabs for indentation, because editors show them at different widths. This is the usual cause when the indentation looks right and the file still fails. Replace the tabs at the start of the lines with spaces, and set your editor to insert spaces in YAML files. A tab inside a quoted value is fine.

### How to include a colon in a YAML value

A colon followed by a space separates a key from its value, so an unquoted title like this one is an error:

<pre tabindex="0"><code>title: Part 1: Setup</code></pre>

Quotes make it plain text:

<pre tabindex="0"><code>title: "Part 1: Setup"</code></pre>

Colons without a space after them don't need quotes. `http://localhost:8080` and `12:30` work as they are.

A missing space is a mistake too. `port:8080` is one piece of text, not a key with a value. On the first line of a file this may not be reported: the output is then split in two by a `---` that you didn't write.

### What happens when a YAML key appears twice

Keys in a mapping must be unique, but programs handle a repeated one differently. Many keep the last value without telling you.

<pre tabindex="0"><code>image: nginx:1.26
port: 80
image: nginx:1.27</code></pre>

This tool shows a warning and leaves both lines in the output, which is still not valid YAML. Delete the one you don't want. Repeated keys inside `{ }`, and a repeat of the first key in a list item, are not detected.

### Unclosed quotes and brackets

Look for a value that starts with `"`, `'`, `[` or `{` and never ends. For `branches: [main, develop` the message is `Expected "," or "]" inside flow sequence`, and a closing `]` fixes it. "Flow" is the name the YAML specification uses for the inline style with brackets.

A value that starts with `{{`, as in Ansible templates, needs quotes around all of it: `path: "{{ app_dir }}"`. Without them YAML reads the braces as a mapping.

### Undefined aliases and unsupported tags

`*default-logging` works only if `&default-logging` appears earlier in the same document. Check the spelling and the order.

Tags such as `!Ref` in CloudFormation or `!vault` in Ansible are valid YAML, but this tool accepts only the standard ones and stops with an error. Format those files with an editor or linter that knows the tag.

## What to check before you replace a file

The formatter builds the file again from what it has read, so more than the indentation changes:

- Blank lines are removed, and there is no line break at the end of the output.
- Empty values are written as `null`.
- Quoted keys get single quotes, and escapes such as `\u00e9` may become the character itself.

A few inputs lose information at the moment. Compare the output with your original if the file has any of these:

- **Comments on their own line** that come first inside a nested block, directly after one, at the end of a document or next to a `---` line. They are dropped.
- **Comments inside brackets** that span several lines. They are dropped, and one between two values can damage the value after it.
- **An anchor on a list or mapping that is itself a list item**, such as `- &web`. The anchor is dropped, and aliases to it stop working.
- **Multiline strings** that start with `|+`, or that have a comment after the `|`. The first can lose blank lines at its end, and the second gets the comment added to its text.

Some valid YAML is refused or misread: values that continue on the next line without `|` or `>`, lists nested on one line (`- - item`), `|2` style indentation hints and `%YAML` directives.

## Practical use cases

- **Docker Compose:** Files often mix `["8080:80"]` with one port per line. After formatting, a changed port shows up as a single line in the diff.
- **Kubernetes:** Format a manifest before you commit it, so that reviewers see the changed field and not a block of moved lines.
- **GitHub Actions:** Check that `run`, `with` and `env` line up under the step they belong to. An `env` one level too far left applies to the whole job.
- **OpenAPI:** Expand the inline schemas in a specification to make long `properties` and `required` lists readable.
- **Ansible:** Find the task that breaks a playbook. The message points to a line, and templates that start with `{{` are a common reason.
- **Shared settings files:** Agree on one indentation width in the team and format existing files once, in a commit of their own.

Valid YAML can still be a wrong configuration. This tool does not know which fields Kubernetes, Compose, GitHub Actions or your application accept, so run their own checks as well.

## <span id="limits-and-resource-protection"></span>Privacy and file limits

The text you paste and the files you upload are read by JavaScript in your browser and are not sent to our servers. Downloads are created in the browser too. The site does not save your YAML, only whether **Auto-process on input** is on. **Share** passes on the address of this page, never your text.

You need a connection to open the page, and it is not built for offline use. The [Privacy Policy](/privacy) explains what our hosting provider sees when you visit.

### Limits and processing

| Limit | Value |
| --- | --- |
| Input size | `2 MiB` |
| Automatic formatting | Up to `256 KiB` |
| Output preview | Up to `256 KiB`. Copy and Download still give you everything |
| Nesting | `250` levels |
| Aliases | `100` followed in each document |
| Values and collections | `100,000` |

Input above `64 KiB` runs in a background thread, where you can cancel it and where it stops after `30 s`.
