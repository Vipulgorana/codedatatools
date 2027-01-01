---
headings:
  definition: 'Text that people can read'
  steps: 'Check two colors'
  examples: 'A gray and a brand color'
  options: 'Text and background'
showExampleSizes: false
definition: |-
  Light gray text looks calm on a good screen and disappears outdoors or for tired eyes. The contrast ratio measures the difference between a text color and what lies behind it.

  The checker compares the ratio with the levels of the Web Content Accessibility Guidelines and suggests a nearby color if the pair falls short.
steps:
  - 'Enter the text color and the background, or pick them.'
  - 'Read the ratio and the five levels.'
  - 'If a level fails, apply one of the suggested colors.'
examples:
  - title: 'Gray text on white'
    input: '#777777 on #ffffff'
    note: '4.47 is just under 4.5. It is never rounded up.'
  - title: 'Teal on a pale tint'
    input: '#0f766e on #f0fdfa'
    note: 'Enough for normal text at AA, not at AAA.'
options:
  - name: 'Text color'
    description: 'Hex, rgb(), hsl(), oklch() or a color name.'
  - name: 'Background'
    description: 'The color directly behind the text. A see-through color is mixed with white first.'
errorReference:
  - code: CONTRAST_TEXT_COLOR
    description: 'The text color cannot be read.'
  - code: CONTRAST_BACKGROUND_COLOR
    description: 'The background color cannot be read.'
  - code: CONTRAST_TRANSPARENT
    description: 'Info. A color is see-through and was mixed before measuring.'
faq:
  - question: 'What counts as large text?'
    answer: 'At least 24 px, or about 18.7 px when bold.'
  - question: 'Do disabled buttons need this contrast?'
    answer: 'No. The guidelines leave inactive controls and pure decoration out.'
  - question: 'Is AA enough?'
    answer: 'AA is what most laws and contracts ask for. AAA is a stricter level for text that must be read easily.'
relatedGuideIds: [css-color-formats]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Ratios to remember

Black on white is 21:1 and two equal colors are 1:1. Normal text needs 4.5:1 at AA, large text and the borders of controls 3:1.

## The levels

| What is measured | AA | AAA |
| --- | --- | --- |
| Normal text | 4.5:1 | 7:1 |
| Large text | 3:1 | 4.5:1 |
| Icons and borders of controls | 3:1 | None |

## Grays on white

| Gray | Ratio | Passes at AA for |
| --- | --- | --- |
| `#595959` | 7:1 | All text, also at AAA |
| `#767676` | 4.54:1 | All text |
| `#777777` | 4.47:1 | Large text only |
| `#949494` | 3.03:1 | Large text only |

## Contrast troubleshooting

**Text on a photo or a gradient.** Check the lightest and the darkest spot behind the letters. The worst pair counts.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The colors are compared in your browser and not sent to our servers.
