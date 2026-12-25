---
headings:
  definition: 'Structs with the right tags'
  steps: 'Make Go structs from JSON'
  examples: 'Two samples'
  options: 'Settings for Go'
showExampleSizes: false
definition: |-
  Go reads JSON into structs, and every field needs a tag with the name from the JSON. This page writes the structs and tags from a sample response, lined up the way gofmt does it.

  Names follow Go habits: order_id becomes OrderID and api_url becomes APIURL.
steps:
  - 'Paste the JSON response.'
  - 'Name the main type, for example Forecast.'
  - 'Copy the code, or download types.go.'
  - 'Change the package name at the top if yours is not main.'
examples:
  - title: 'A weather forecast'
    input: |-
      {
        "station_id": 82,
        "updated": "2025-08-14T06:00:00Z",
        "hours": [
          { "temp": 18, "wind_kmh": 11 },
          { "temp": 19.5, "wind_kmh": 9, "alert": "fog" }
        ]
      }
    note: 'temp is a float64 because of 19.5. alert is a *string with omitempty, so you can tell a missing alert from an empty one.'
  - title: 'Stock by article number'
    input: '{ "stock": { "10023": 4, "10024": 0, "10077": 12 } }'
    note: 'The keys are article numbers, so stock is a map[string]int and not a struct with three fields.'
options:
  - name: 'Type name'
    description: 'The struct for the whole document. The others are named after their keys.'
  - name: 'Read dates'
    description: 'On by default. A date with a time and a zone becomes a time.Time, and the import is added.'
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
  - question: 'Why are some fields pointers?'
    answer: 'They are null or missing in part of the sample. With a plain bool you couldn''t tell false from missing. If you don''t care about the difference, remove the * and keep the tag.'
  - question: 'int or int64?'
    answer: 'Numbers up to 32 bits are int. Larger ones are int64, so the code also works on a 32-bit system. Numbers beyond that become a *big.Int, which has no limit.'
  - question: 'Can I use the structs for YAML or a database?'
    answer: 'The tags are for encoding/json. For YAML add a tag such as yaml:"order_id" next to the json one.'
  - question: 'Does it work with unknown fields?'
    answer: 'Yes. encoding/json skips fields that the struct doesn''t have, so you can delete the ones you don''t need.'
relatedGuideIds: [large-numbers-in-json]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Reading the JSON

<pre tabindex="0"><code>var f Forecast
if err := json.Unmarshal(body, &amp;f); err != nil {
	return err
}</code></pre>

When the response is a list, write `var f []Forecast`.

## Go troubleshooting

**All fields are empty after Unmarshal.** The names in the tags don't match the JSON, or you renamed a field so that it starts with a small letter. Go only fills fields that start with a capital.

**"cannot unmarshal string into Go struct field".** The API sends the number in quotes. Add `,string` to the tag: `json:"id,string"`.

**"cannot unmarshal array into Go value".** The document is a list. Unmarshal into a slice.

**"parsing time".** The API sends a date without a zone, and `time.Time` only reads the full form. Turn off **Read dates** and use `time.Parse`.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Updates as you type | Up to `512 KiB` |
| Output preview | Up to `512 KiB` |

The sample is read in your browser and not sent to our servers. The code for a test document passed gofmt and go vet, and the program wrote the same JSON back.
