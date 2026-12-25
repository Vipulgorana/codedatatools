---
headings:
  definition: 'Tidy YAML that means the same'
  steps: How to format YAML online
  examples: YAML formatting examples
  options: Formatting options
definition: |-
  A YAML formatter, also called a YAML beautifier or pretty printer, makes configuration files easier to read by applying consistent indentation and spacing. It can also expand inline lists and mappings into separate lines.

  In YAML, indentation determines which settings belong together. A misplaced line can change the structure of a file even when the syntax is valid.

  This formatter supports YAML 1.2 files with comments, anchors, aliases and multiple documents, but not custom tags such as !Ref. If it finds a syntax error, it shows the line and column. Correct the syntax error before formatting the file again.
steps:
  - Paste YAML into Input YAML, choose Upload for a .yaml or .yml file, or select Sample.
  - 'Pick 2 spaces or 4 spaces under Indent. Turn Preserve # comments off to remove the comments. On a phone, both are under Settings.'
  - The formatted YAML appears on the right. A file above 256 KiB is formatted when you select Format YAML.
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
    note: Each port and environment variable gets its own line, so a later change is easy to spot in a diff. The api item already belonged to depends_on, because YAML allows a list to start in the same column as its key. Indenting it only makes that easier to see. The ports keep their quotes and stay strings.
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
    note: The formatter keeps both references to &default-logging, so the log limits can still be changed in one place. In this file, each comment stays with the same entry.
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
    note: The documents stay separate, and the first one also gets a --- line. The nginx.conf text moves with its key, but the string is the same, including the extra spaces before listen.
options:
  - name: 'Indent: 2 spaces (default)'
    description: A common choice for Kubernetes manifests, Docker Compose files and GitHub Actions workflows.
  - name: 'Indent: 4 spaces'
    description: Useful when a project already uses 4 spaces, because formatting then changes fewer lines.
  - name: 'Preserve # comments (on by default)'
    description: 'Preserves YAML comments during formatting. Their indentation and line may change when inline lists or mappings are expanded. Disable this option to remove comments. A # inside a quoted or multiline string is part of the text.'
  - name: Update as you type
    description: Formats shortly after you stop typing. Input above 256 KiB waits for the Format YAML button.
errorReference:
  - code: YAML_EMPTY_INPUT
    description: 'The input is empty or has only spaces and line breaks.'
  - code: YAML_TAB_INDENT
    description: 'A line is indented with a tab. Use spaces.'
  - code: YAML_BAD_INDENT
    description: 'A line is indented further than the entries around it allow.'
  - code: YAML_UNCLOSED_STRING
    description: 'A quoted value has no closing quote. Text that continues on the next line must be indented further than its key.'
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
  - code: YAML_UNQUOTED_TEMPLATE
    description: 'Warning. An unquoted {{ … }} is read as nested inline mappings, not as text. Put quotes around the value.'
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
    answer: 'Your YAML is processed in your browser. It is not uploaded to our servers, and the site does not save it. Still, replace passwords and tokens with dummy values first, because browser extensions and clipboard managers may be able to read what you paste.'
  - question: Can this tool fix YAML indentation automatically?
    answer: 'It makes valid indentation consistent, but it does not repair broken indentation. If the indentation causes a syntax error, the message shows where to look. A line under the wrong parent can still be valid YAML, so check the structure too.'
  - question: Should I use two or four spaces in YAML?
    answer: 'YAML does not require a fixed indentation width. Two and four spaces are both valid choices. Two spaces keep deeply nested files narrower, while four spaces may suit an existing project. Follow the indentation style already used in your repository.'
  - question: Can I format YAML without removing comments?
    answer: 'Yes. Preserve # comments is on by default and keeps the text of your comments. When an inline list or mapping is expanded, a comment at the end of a line stays with the entry before it. A comment after a nested list or mapping can move above it, so check those.'
  - question: Does it validate Kubernetes or Docker Compose files?
    answer: 'No. It is a YAML syntax checker, so a manifest with a misspelled field can format without an error. For Kubernetes, run kubectl apply --dry-run=server -f manifest.yaml, which needs access to a cluster. For Compose, run docker compose -f compose.yaml config --quiet. Replace the file names with your own.'
  - question: Can I format several YAML documents in one file?
    answer: 'Yes. Separate them with a line that contains only three hyphens. The documents keep their order. If the first one has no --- line, it gets one.'
  - question: Why are yes, no, on and off treated as strings?
    answer: 'In the YAML 1.2 Core Schema only true and false are booleans, also written True, TRUE, False or FALSE. Parsers that follow YAML 1.1, such as PyYAML, also read yes, no, on and off as booleans. The formatter does not change these words. Quote them if you mean text.'
  - question: Can formatting change the meaning of my YAML?
    answer: 'Formatting is intended to preserve your data, although the resulting file may look different. Inline collections can expand, empty values may be written as null, and comments may move. Our tests compare the data before and after formatting with a second YAML parser. Review the changes before replacing an important configuration file.'
  - question: What is the difference between YAML and YML?
    answer: 'Only the file extension. Both hold the same format, so this page is also a YML formatter. RFC 9512 prefers .yaml. Some programs expect an exact file name, so check before you rename a file.'
relatedGuideIds:
  - json-vs-yaml
  - yaml-multiline-strings
review:
  status: approved
  reviewer: Founder
  date: 2026-12-22
---

## Common YAML errors and troubleshooting

Formatting stops at the first syntax error. If a value spans several lines, the error may be reported where it starts.

### How to fix YAML indentation errors

Keys in the same mapping must start in the same column. Here `host` already has a value, so `port` can't be nested under it:

<pre tabindex="0"><code>server:
  host: localhost
    port: 8080</code></pre>

The message is "This line is indented differently from the keys above it." Align both keys under `server`:

<pre tabindex="0"><code>server:
  host: localhost
  port: 8080</code></pre>

If `port` started in the first column, the file would be valid, but `port` would no longer be part of `server`. To check where each value belongs, [convert the file to JSON](/yaml-to-json).

### Why tabs cause YAML parsing errors

YAML does not allow tabs for indentation, and a tab can look the same as spaces in an editor. Replace tabs at the start of lines with spaces, and set your editor to insert spaces in YAML files.

### How to include a colon in a YAML value

A colon followed by a space separates a key from its value, so an unquoted title like this one is an error:

<pre tabindex="0"><code>title: Part 1: Setup</code></pre>

Wrap the value in quotes so the colon is treated as part of the string:

<pre tabindex="0"><code>title: "Part 1: Setup"</code></pre>

Colons without a space after them don't need quotes. `http://localhost:8080` and `12:30` work as they are.

Without the space, `port:8080` is one string, not a key with a value. It is valid YAML, so no error is shown.

### What happens when a YAML key appears twice

The YAML specification requires unique keys within a mapping. Some programs report a repeated key, and others silently keep one of the values.

<pre tabindex="0"><code>image: nginx:1.26
port: 80
image: nginx:1.27</code></pre>

This tool shows a warning and keeps both lines, so the output is still invalid. Delete the one you don't need.

### Unclosed quotes and brackets

Check that each opening quote or bracket has a closing one. For `branches: [main, develop` the message is `Expected "," or "]" inside flow sequence`, and a closing `]` fixes it. "Flow" is the YAML term for the inline style.

Put quotes around a value that starts with `{{`, as in Ansible templates: `path: "{{ app_dir }}"`. Without them, YAML reads the braces as inline mappings. The tool then shows a warning, or an error if more text follows the braces.

### Undefined aliases and unsupported tags

`*default-logging` works only if `&default-logging` appears earlier in the same document.

Tags such as `!Ref` in CloudFormation or `!vault` in Ansible are valid YAML, but this tool accepts only the standard tags and stops with an error. The [YAML Validator](/yaml-validator) accepts them if you only want to check the file.

## What changes besides indentation

- Extra blank lines between entries are generally removed. Line breaks within multiline strings are handled according to the string's YAML block style, such as `|` or `>`.
- Empty values are written as `null`.
- Inline lists and mappings are expanded. A comment inside the brackets stays with its entry, so `# HTTPS` in `[80, 443 # HTTPS` still follows `443`.
- An unquoted or quoted value that runs over several lines is joined into one line.

Keys stay in the same order. Values written on one line keep their quotes, escapes and number formats.

## Practical use cases

- **Docker Compose:** Put each port or variable on its own line, so that changes are easy to review.
- **Kubernetes:** Format manifests before a commit, so that later diffs show changed fields and not indentation.
- **GitHub Actions:** Check whether [environment variables](https://docs.github.com/actions/learn-github-actions/variables) are defined at the workflow, job or step level. Their position determines where they apply.
- **OpenAPI:** Expand inline schemas to make long `properties` and `required` lists readable.
- **Ansible:** Find the line and column of a syntax error before you run a playbook.

Valid YAML can still be a wrong configuration. This tool does not know which fields [Kubernetes](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_apply/), [Docker Compose](https://docs.docker.com/reference/cli/docker/compose/config/), GitHub Actions or your application accept, so run their own checks as well.

## <span id="limits-and-resource-protection"></span>Privacy and file limits

Pasted text and uploaded files are processed in your browser and are not sent to our servers. Downloads are created there too. **Share** passes on the address of this page, not your text.

The site does not save your YAML. It keeps a few preferences in your browser, such as the **Update as you type** setting, your theme, favorites and recently opened tools.

The [Privacy Policy](/privacy) explains what our hosting provider sees when you visit.

### Limits and processing

| Limit | Value |
| --- | --- |
| Input size | `2 MiB` |
| Updates as you type | Up to `256 KiB` |
| Output preview | Up to `256 KiB`. Copy and Download still give you everything |
| Nesting | `250` levels |
| Aliases | `100` followed in each document |
| Values and collections | `100,000` |

Input above `64 KiB` runs in a background thread, where you can cancel it and where it stops after `30 s`.
