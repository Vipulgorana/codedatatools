---
headings:
  definition: 'Data classes from a response'
  steps: 'Make Kotlin data classes from JSON'
  examples: 'Two samples'
  options: 'Settings for Kotlin'
showExampleSizes: false
definition: |-
  Kotlin needs one data class for each kind of object in a JSON response. This page writes them from a sample, with the annotations for kotlinx.serialization, Moshi or Gson.

  Whether a type ends in ? decides if your app crashes on a missing field. The sample decides it here: a field is nullable if it is null or missing at least once.
steps:
  - 'Paste a response, best with several items in its lists.'
  - 'Pick the library that your project uses.'
  - 'Type a name for the main class.'
  - 'Copy the code, or download it as Root.kt.'
examples:
  - title: 'A playlist'
    input: |-
      {
        "list_id": "pl-77",
        "tracks": [
          { "title": "Intro", "seconds": 48 },
          { "title": "Harbour", "seconds": 215, "explicit": true }
        ],
        "shared": null
      }
    note: 'explicit is a Boolean? with null as its default, so the first track loads too. shared is always null, so its type is JsonElement? until you know more.'
  - title: 'A key with a hyphen'
    input: '{ "user-agent": "app/2.1", "object": "event", "retries": 0 }'
    note: 'A hyphen is not allowed in a Kotlin name, and object is a reserved word. Both get a new name and keep the old one in @SerialName.'
options:
  - name: 'Class name'
    description: 'The class for the whole document.'
  - name: 'Library'
    description: 'kotlinx.serialization, Moshi with generated adapters, or Gson.'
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
  - question: 'Which library should I use?'
    answer: 'kotlinx.serialization is made by the Kotlin team and works on Android, iOS and the server. Moshi is a good choice in an Android project that has it already. Gson ignores Kotlin''s rules about null.'
  - question: 'What is wrong with Gson and Kotlin?'
    answer: 'Gson builds objects without calling the constructor. A String that is missing in the JSON becomes null although its type has no ?, and the crash comes later, somewhere else.'
  - question: 'What happens to dates?'
    answer: 'They stay a String. Turn them into an Instant where you need one, for example with Instant.parse(placedAt).'
  - question: 'Why do some fields have = null?'
    answer: 'They were missing in part of the sample. Without a default value, kotlinx.serialization stops with an error if the field isn''t there.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Reading the JSON

<pre tabindex="0"><code>val json = Json { ignoreUnknownKeys = true }
val playlist = json.decodeFromString&lt;Root&gt;(text)
val many = json.decodeFromString&lt;List&lt;Root&gt;&gt;(text)</code></pre>

## Kotlin troubleshooting

**"Serializer for class 'Root' is not found".** The plugin is missing. Add `kotlin("plugin.serialization")` to the plugins in your Gradle file. The library alone isn't enough.

**"Encountered an unknown key".** The API sends more fields than your class has. Set `ignoreUnknownKeys = true`, as above.

**"Field 'x' is required".** The field is missing in this response. Add a ? and `= null`.

**Moshi says "Cannot serialize Kotlin type".** The adapters weren't generated. Add moshi-kotlin-codegen with KSP to the build.

## Limits and data handling<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Automatic processing | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

The sample is not sent to our servers. The kotlinx.serialization and Gson classes were compiled, and a program read a test document and wrote the same JSON back. The Moshi classes were compiled only.
