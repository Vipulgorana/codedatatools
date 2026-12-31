---
headings:
  definition: "How the colors are chosen"
  steps: "Make a palette"
  examples: "Base colors"
  options: "Settings"
showExampleSizes: false
definition: "Each scheme turns the hue of your color around the color wheel and keeps its saturation and lightness. The shades keep the hue and change the lightness."
steps:
  - "Enter a color, pick one, or ask for a random one."
  - "Select a swatch to copy its value."
  - "Copy the whole palette as CSS variables."
examples:
  - title: "A blue"
    input: "#3366cc"
    note: "Any CSS color form works."
  - title: "A named color"
    input: "tomato"
    note: "Names are read as CSS defines them."
errorReference:
  - code: PALETTE_EMPTY_INPUT
    description: "There is no color."
  - code: PALETTE_INVALID_COLOR
    description: "The text is not a color the browser format allows."
faq:
  - question: "Are these colors safe for text?"
    answer: "Not by default. Check pairs with the Color Contrast Checker."
  - question: "What is a complementary color?"
    answer: "The one on the opposite side of the wheel, 180 degrees away."
  - question: "Is transparency kept?"
    answer: "No. Palettes are built from the solid color."
relatedGuideIds: [css-color-formats]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Palette troubleshooting

**Gray gives one hue only.** A gray has no hue to turn, so every scheme stays gray.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The colors are computed in your browser.
