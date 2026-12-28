---
heading: Which XML tool do you need?
---

| You want to | Use |
| --- | --- |
| Find the line that breaks a file | [XML Validator](/xml-validator) |
| Read a feed or a SOAP message that came as one line | [XML Formatter](/xml-formatter) |
| Look around in a large file and copy an XPath | [XML Viewer](/xml-viewer) |
| Send a smaller file | [XML Minifier](/xml-minifier) |
| Use the data in JavaScript or an API | [XML to JSON](/xml-to-json) |
| Open the records in a spreadsheet | [XML to Excel](/xml-to-excel) or [XML to CSV](/xml-to-csv) |
| Import a sheet into a program that wants XML | [Excel to XML](/excel-to-xml) |
| Turn JSON into XML | [JSON to XML](/json-to-xml) |

## Well-formed or valid?

A file is well-formed when every tag is closed, there is one outer element and signs such as `&` are escaped. That is what the validator checks here. Valid means more: the file also follows the schema (XSD) of the program that will read it. If your file is well-formed and still refused, ask for the schema or a working example and compare the two.

## What gets lost on the way to JSON or a table

JSON has no attributes, no comments and no difference between one element and a list of one. A table has no nesting at all. The converters ask you how to handle attributes and lists, and warn you when something can't be carried over. Keep the XML file as the original.
