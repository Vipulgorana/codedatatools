---
heading: Which YAML tool do you need?
---

| You want to | Use |
| --- | --- |
| Find out why a program refuses the file | [YAML Validator](/yaml-validator) |
| Even out the indentation and keep the comments | [YAML Formatter](/yaml-formatter) |
| See which values are text, numbers or true and false | [YAML to JSON](/yaml-to-json) |
| Turn an API response into a config file | [JSON to YAML](/json-to-yaml) |
| Read a `pyproject.toml` or `Cargo.toml` in a script | [TOML to JSON](/toml-to-json) |
| Write a TOML config from data you have | [JSON to TOML](/json-to-toml) |

## Valid does not mean right

YAML has few rules, so a mistake often makes a different file and not a broken one. A line that is two spaces too far left belongs to another setting. The word `no` is text in one program and false in another. If the validator finds nothing and the setting still has no effect, convert the file to JSON. There the brackets show what belongs where.

## Three habits that prevent most errors

- Indent with spaces. YAML does not allow tabs there.
- Put quotes around versions, ZIP codes, times and the words yes, no, on and off.
- Leave a space after each colon: `port: 8080` is a setting, `port:8080` is one piece of text.

These tools know YAML but not Kubernetes, Docker Compose or GitHub Actions. A misspelled field name passes, and only the program itself can tell you.
