---
headings:
  definition: 'Dart models without a build step'
  steps: 'Make Dart classes from JSON'
  examples: 'Two samples'
  options: 'Settings for Dart'
showExampleSizes: false
definition: |-
  Dart can't fill a class from JSON by itself. You write fromJson and toJson for each class, or let a package generate them. For a handful of responses, writing them once is enough, and this page does it for you.

  The result is plain Dart with null safety. It needs no package, so you can paste it into a Flutter project and use it right away.
steps:
  - 'Paste a response from your API.'
  - 'Name the main class, for example Recipe.'
  - 'Copy the code into a file in lib, or download it.'
  - 'Call Recipe.fromJson(jsonDecode(body)) where you load the data.'
examples:
  - title: 'A recipe'
    input: |-
      {
        "id": 5,
        "title": "Lentil soup",
        "rating": 4.5,
        "steps": ["Rinse", "Simmer"],
        "author": { "name": "Noor", "avatar_url": null }
      }
    note: 'avatar_url is null here, so its type is dynamic. If you know that it is a text, change it to String?.'
  - title: 'Whole numbers mixed with decimals'
    input: '[{ "lat": 52, "lng": 4.9 }, { "lat": 48.8, "lng": 2 }]'
    note: 'JSON writes 52.0 as 52, and Dart would refuse to put that int into a double. The code uses (json[...] as num).toDouble(), which takes both.'
options:
  - name: 'Class name'
    description: 'The class for the whole document. The others are named after their keys.'
  - name: 'Read dates'
    description: 'On by default. A date with a time and a zone goes through DateTime.parse and toIso8601String.'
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
  - question: 'Do I need json_serializable or freezed?'
    answer: 'Not for this code. They pay off with many classes that change often, because they write fromJson again after every change. Then you need build_runner.'
  - question: 'Why are the fields final?'
    answer: 'Flutter widgets work best with data that doesn''t change. If you want to edit an object, add a copyWith method or remove final.'
  - question: 'Can I paste a list?'
    answer: 'Yes. The code starts with a comment that says List<Root>, and you load it with (jsonDecode(body) as List).map((e) => Root.fromJson(e)).toList().'
  - question: 'What about very large IDs on the web?'
    answer: 'Dart compiled to JavaScript rounds whole numbers above 9,007,199,254,740,991. Ask the API for text if your app also runs in a browser.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Loading the data in Flutter

<pre tabindex="0"><code>final response = await http.get(url);
final recipe = Recipe.fromJson(
  jsonDecode(response.body) as Map&lt;String, dynamic&gt;,
);</code></pre>

## Dart troubleshooting

**"type 'Null' is not a subtype of type 'String'".** The API sent null, or left the field out, where your sample always had a text. Add that response to the sample, or put a ? after the type and after `as String`.

**"type 'int' is not a subtype of type 'double'".** That comes from code written by hand. Use `(value as num).toDouble()`.

**"type 'List&lt;dynamic&gt;' is not a subtype of type 'Map&lt;String, dynamic&gt;'".** The document starts with `[`. Load it as a list, as above.

**Umlauts look broken.** `response.body` guesses the encoding if the server doesn't name one. Use `utf8.decode(response.bodyBytes)`.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

The sample stays in your browser. The code for a test document has no findings in dart analyze, and a program that read and wrote the document gave the same JSON.
