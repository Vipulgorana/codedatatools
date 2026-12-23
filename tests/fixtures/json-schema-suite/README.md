# JSON Schema Test Suite

Fixtures for `src/engines/json-schema-validate/suite.test.ts`. They are test data only and are never shipped.

- Source: [JSON-Schema-Test-Suite](https://github.com/json-schema-org/JSON-Schema-Test-Suite) (MIT, see `LICENSE`), taken from the `json/` folder of the `jsonschema` 4.26.0 source package on PyPI.
- One file per draft. Each key is the path of an original test file without `.json`. Only whitespace between tokens was removed, so numbers are written as in the original.
- Not included: `remotes/`, because the tool never loads another file. The test counts the cases that need one.
