---
headings:
  definition: 'Records or POJOs from JSON'
  steps: 'Make Java classes from JSON'
  examples: 'Two samples'
  options: 'Settings for Java'
showExampleSizes: false
definition: |-
  This page writes the Java types for a JSON document, as records or as plain classes with getters and setters. Everything lands in one file, with the inner types nested in the outer one.

  Names that Java can't use, such as class or first-name, get another name and an annotation, so Jackson or Gson still finds them.
steps:
  - 'Paste a response with more than one item in its lists.'
  - 'Set the class name to what your file will be called. OrderResponse goes into OrderResponse.java.'
  - 'Choose records or classes, and Jackson or Gson.'
  - 'Copy the code or download it.'
examples:
  - title: 'A parcel with two stops'
    input: |-
      {
        "tracking-no": "PX 1180",
        "class": "express",
        "stops": [
          { "city": "Lyon", "at": "2025-05-02T08:10:00Z" },
          { "city": "Turin", "at": null, "delayed": true }
        ]
      }
    note: 'class is a reserved word, so the field is classValue with an annotation. delayed is a Boolean and not a boolean, because it can be missing.'
  - title: 'One value per line'
    input: |-
      {"id":1,"score":7}
      {"id":2,"score":7.5}
      {"id":3000000000,"score":9}
    note: 'Log files often look like this. The lines are read as one list. The third id is too large for an int, so all of them are long.'
options:
  - name: 'Class name'
    description: 'The outer type, and the name your .java file needs.'
  - name: 'Written as'
    description: 'Records (Java 16 and newer) or classes with getters and setters.'
  - name: 'Library'
    description: 'Jackson writes @JsonProperty and Gson @SerializedName, only where the names differ.'
  - name: 'Read dates'
    description: 'Off by default, because both libraries need extra setup for OffsetDateTime. Dates are a String until you turn it on.'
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
  - question: 'Can Jackson read records?'
    answer: 'Yes, since version 2.12. Gson reads them since 2.10. For older versions choose classes.'
  - question: 'Why Integer in one place and int in another?'
    answer: 'An int can''t be null. A number that is null or missing somewhere in the sample gets the boxed type, so you can tell 0 from nothing.'
  - question: 'Does it write Lombok annotations?'
    answer: 'No. Choose classes, delete the getters and setters and put @Data above the class. The field annotations stay as they are.'
  - question: 'Why is the getter called geteMail?'
    answer: 'That is the JavaBeans rule for a name whose second letter is a capital, such as eMail. Jackson reads getEMail as a different field, email.'
relatedGuideIds: [large-numbers-in-json]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Reading the JSON

<pre tabindex="0"><code>// Jackson
Root one = new ObjectMapper().readValue(json, Root.class);
List&lt;Root&gt; many = mapper.readValue(json, new TypeReference&lt;&gt;() {});

// Gson
Root one = new Gson().fromJson(json, Root.class);</code></pre>

## Java troubleshooting

**UnrecognizedPropertyException.** The response has a field that your sample didn't. Jackson stops there by default. Set `FAIL_ON_UNKNOWN_PROPERTIES` to false, or add the field.

**"Java 8 date/time type not supported".** You turned on **Read dates**. Add the `jackson-datatype-jsr310` package and register its `JavaTimeModule`.

**"class Root is public, should be declared in a file named Root.java".** The file name and the class name have to match.

**A field is Object.** Its values were null or of different types in the sample. The note above the result says where.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

Your sample stays in the browser. Records and classes for both libraries were compiled and run with a test document, and the JSON that came back was the same.
