---
headings:
  definition: 'Gradients without guessing'
  steps: 'Build a gradient'
  examples: 'A banner and a spotlight'
  options: 'Shape, angle and colors'
showExampleSizes: false
definition: |-
  A CSS gradient is painted by the browser, so it stays sharp at any size and needs no image file.

  Pick the shape, move the colors to where you want them and copy the finished CSS.
steps:
  - 'Choose a straight, round or conic shape.'
  - 'Set the colors and drag them into place.'
  - 'Copy the CSS into your stylesheet.'
examples:
  - title: 'From teal to yellow'
    input: 'linear 90 #0f766e #facc15'
    note: '90 degrees runs from left to right. The plain color on the first line is a fallback.'
  - title: 'A colorful spotlight'
    input: 'radial #1d4ed8 #facc15 vivid'
    note: 'Mixing in OKLCH keeps the middle from turning gray.'
options:
  - name: 'Shape and angle'
    description: '0 degrees points up and 90 points right. A circle has no angle.'
  - name: 'Colors'
    description: 'Two to ten, each with its place in percent.'
  - name: 'Keep the middle colorful'
    description: 'Mixes in OKLCH and adds a line for older browsers above it.'
  - name: 'Repeat'
    description: 'Tiles the gradient, for stripes.'
errorReference:
  - code: GRADIENT_FEW_COLORS
    description: 'A gradient needs at least two colors.'
  - code: GRADIENT_INVALID_COLOR
    description: 'A color cannot be read.'
faq:
  - question: 'How do I make hard stripes?'
    answer: 'Give two colors the same place, so there is no room to blend.'
  - question: 'Can text sit on a gradient?'
    answer: 'Yes, but check the contrast against the lightest and darkest part.'
  - question: 'Does it animate?'
    answer: 'Gradients do not blend between each other by default. Moving background-position is the usual way.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Where to use it

Put the rule on the element that needs the color. A gradient is an image, so use background or background-image, not background-color.

## Gradient troubleshooting

**Visible bands.** A long gradient between close colors has few steps. Add more difference or make it shorter.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The gradient is built in your browser and nothing is sent to our servers.
