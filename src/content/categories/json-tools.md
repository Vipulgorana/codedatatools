---
heading: Which JSON tool fits the job?
---

| Your situation | Use |
| --- | --- |
| The response is one long line | [JSON Formatter](/json-formatter) |
| A program says "Unexpected token" | [JSON Validator](/json-validator) for the place, [JSON Repair](/json-repair) to mend it |
| You look for one value in a big file | [JSON Viewer](/json-viewer) |
| You want to see how the parts are connected | [JSON Visualizer](/json-visualizer) |
| Two responses should be the same and aren't | [JSON Diff](/json-diff) |
| Each line of the file is its own record | [JSONL Viewer](/jsonl-viewer) |
| A colleague wants a spreadsheet | [JSON to Excel](/json-to-excel) or [JSON to CSV](/json-to-csv) |
| You need types for an API | [JSON to TypeScript](/json-to-typescript), [Python](/json-to-python), [C#](/json-to-csharp), [Dart](/json-to-dart) or another language above |
| Someone should not send you wrong data | [JSON Schema Generator](/json-schema-generator), then [JSON Schema Validator](/json-schema-validator) |
| You need records for a test | [Mock Data Generator](/mock-data-generator) |
| A long text has to go into a JSON field | [JSON Escape](/json-escape) |

## Long IDs stay as they are

JavaScript rounds whole numbers above 9007199254740991, and many online tools read your file with JavaScript. Then an ID such as `7205759403792793601` comes out with other digits at the end. The formatter, viewer, minifier and converters here copy the digits from your text. The guide on [large numbers in JSON](/guides/large-numbers-in-json) shows how to find out where yours got lost.

## Start with the first error

One missing comma can make a parser stumble over everything after it. Fix the first message only, then check again. The mistake is often at the end of the line above the one that is named.
