---
headings:
  definition: "What an aspect ratio is"
  steps: "Find a ratio and a new size"
  examples: "Common sizes"
  options: "Settings"
showExampleSizes: false
definition: "An aspect ratio is the width of a picture or screen compared with its height. 1920 by 1080 is 16:9, because both numbers divide by 120.\n\nScale both sides by the same factor and the ratio stays, so nothing looks stretched."
steps:
  - "Enter the width and height you have."
  - "Type a new width or a new height."
  - "Copy the size."
examples:
  - title: "A full HD video at 1280 wide"
    input: "1920x1080 width 1280"
    note: "The ratio stays 16:9."
  - title: "A common laptop screen"
    input: "1366x768"
    note: "It is close to 16:9 but not exactly."
options:
  - name: "Width and height"
    description: "Any unit, as long as both use the same one."
  - name: "New width or height"
    description: "Fill one. The other side is calculated."
errorReference:
  - code: RATIO_EMPTY_INPUT
    description: "There is no size."
  - code: RATIO_INVALID_SIZE
    description: "A side is missing, zero or too large."
faq:
  - question: "Why is the ratio a strange one like 683:384?"
    answer: "The two numbers have few common divisors. The row “Close to” names the usual ratio nearby."
  - question: "Does this resize my picture?"
    answer: "No. Use the Image Resizer for that."
  - question: "Which ratio is a phone screen held upright?"
    answer: "Many are close to 9:16 or taller. Enter the pixel size of the screen to see it."
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Ratio troubleshooting

**Whole pixels.** A new size can have decimals. Screens and image files need whole pixels, so a rounded size is shown as well.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The arithmetic runs in your browser.
