---
headings:
  definition: 'From a response to C# classes'
  steps: 'Make C# classes from JSON'
  examples: 'Two samples'
  options: 'Settings for C#'
showExampleSizes: false
definition: |-
  Paste a response from an API and get the C# classes that System.Text.Json or Newtonsoft.Json can fill with it. Each nested object becomes a class of its own.

  A field that is null or missing somewhere in the sample gets a ?, for example bool? or string?. Fields that are always there get a default value, so the compiler gives no nullable warnings.
steps:
  - 'Paste the JSON. A list with several items is better than one item, because it shows which fields can be missing.'
  - 'Type a class name such as OrderResponse.'
  - 'Pick classes or records, and the library your project uses.'
  - 'Copy the code, or download it as Root.cs.'
examples:
  - title: 'An order from a web shop'
    input: |-
      {
        "order_id": 4711,
        "placed_at": "2025-11-03T14:30:00Z",
        "items": [
          { "sku": "MUG-1", "price": 12.5 },
          { "sku": "TEE-2", "price": 20, "gift": true }
        ]
      }
    note: 'gift is a bool? because the first item doesn''t have it. price is a double because one of the two values has decimals.'
  - title: 'Exchange rates by day'
    input: '{ "base": "EUR", "rates": { "2025-01-02": 1.0321, "2025-01-03": 1.0299 } }'
    note: 'The dates are data and not names, so rates becomes a Dictionary instead of a class with a property for every day.'
options:
  - name: 'Class name'
    description: 'The class for the whole document. The others are named after their keys, and items gives Item.'
  - name: 'Written as'
    description: 'Classes with get and set, or positional records.'
  - name: 'Library'
    description: 'System.Text.Json, which is built into .NET, or Newtonsoft.Json.'
  - name: 'Read dates'
    description: 'On by default. A date with a time and a zone becomes a DateTimeOffset.'
  - name: 'Decimal for prices'
    description: 'Off by default. Writes decimal instead of double for all numbers with a decimal point.'
errorReference:
  - code: TYPES_NO_OBJECT
    description: 'The document holds no object with named fields, so there is no class to write.'
  - code: TYPES_MIXED
    description: 'Warning. One field has values of different types. The message lists the places.'
  - code: TYPES_ONLY_NULL
    description: 'Info. A field is null everywhere in the sample, so its type is unknown.'
  - code: JSON_LINES
    description: 'Notice. There is one JSON value per line, and the lines are read as one list.'
  - code: JSON_DUPLICATE_KEY
    description: 'Warning. A name repeats in one object. The last value counts.'
  - code: JSON_UNEXPECTED_CHARACTER
    description: 'A character stands where JSON doesn''t allow it.'
  - code: JSON_UNEXPECTED_END
    description: 'The JSON stops too early, often because the paste was cut off.'
  - code: JSON_TRAILING_COMMA
    description: 'A comma stands before a closing bracket.'
  - code: JSON_MISSING_COMMA
    description: 'A comma between two items is missing.'
  - code: JSON_MISSING_COLON
    description: 'A colon after a name is missing.'
  - code: JSON_EXPECTED_KEY
    description: 'Names need double quotes.'
  - code: JSON_INVALID_NUMBER
    description: 'A number is not written as JSON allows, such as 007 or .5.'
  - code: JSON_INVALID_ESCAPE
    description: 'A backslash is followed by a wrong character.'
  - code: JSON_CONTROL_CHARACTER_IN_STRING
    description: 'A text contains a raw line break or tab.'
  - code: JSON_UNTERMINATED_STRING
    description: 'A text has no closing quote.'
  - code: JSON_COMMENT_NOT_ALLOWED
    description: 'JSON has no comments.'
  - code: JSON_TRAILING_CONTENT
    description: 'More text follows after the end of the document.'
  - code: INPUT_INVALID_UNICODE
    description: 'The text contains half of a character pair.'
  - code: INPUT_TOO_DEEP
    description: 'The document has more than 500 levels.'
  - code: INPUT_TOO_COMPLEX
    description: 'The document has more than 300,000 values.'
faq:
  - question: 'Why does every property have an attribute?'
    answer: 'System.Text.Json tells upper and lower case apart unless you change its settings, so order_id and even name would not find OrderId and Name. With the attribute it works with any settings.'
  - question: 'Classes or records?'
    answer: 'Records are shorter, compare by value and can''t be changed by accident, which suits a response you only read. Entity Framework and some form libraries want classes with setters.'
  - question: 'Which .NET version do I need?'
    answer: 'Classes need C# 8 for the ? on reference types, and records need C# 9, which came with .NET 5. In an older project, delete the ? after string and the class names.'
  - question: 'What happens to a number with 30 digits?'
    answer: 'It doesn''t fit in a long. For Newtonsoft.Json the type is BigInteger, and for System.Text.Json it is JsonElement, which keeps the digits as text.'
relatedGuideIds: [large-numbers-in-json]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Using the classes

<pre tabindex="0"><code>var order = JsonSerializer.Deserialize&lt;Root&gt;(json);
var orders = JsonSerializer.Deserialize&lt;List&lt;Root&gt;&gt;(json); // when the JSON starts with [</code></pre>

If the document is a list, the code starts with a comment that says so.

## C# troubleshooting

**"The JSON value could not be converted to System.Int32".** The API sent a decimal, a text or null where your sample had a whole number. Add that response to the sample and make the classes again.

**A date is read as text.** Only dates with a time and a zone, such as `2025-11-03T14:30:00Z`, are turned into a DateTimeOffset. A day alone stays a string. Change it to DateOnly if you want.

**Two classes look the same.** billing and shipping each get their own class even if the fields match. Delete one and use the other for both.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

The code is written in your browser and the sample is not sent to our servers. The outputs for a sample with nested lists, reserved words and long numbers were compiled with .NET, and the JSON was the same after reading and writing it.
