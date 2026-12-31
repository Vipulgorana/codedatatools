---
headings:
  definition: "What the test shows"
  steps: "Test a keyboard"
  examples: "Key codes"
  options: "Settings"
showExampleSizes: false
definition: "The tool marks each key that reaches the browser. A key that never lights up is broken, or is taken by the system before the browser sees it."
steps:
  - "Click the test area."
  - "Press the keys one by one, or several at once."
  - "Look for keys that stay unmarked."
examples:
  - title: "The code of the letter A"
    input: "KeyA"
    note: "The code names a place on the keyboard, not the letter printed there."
  - title: "The space bar"
    input: "Space"
    note: "Its code is the same on every layout."
errorReference:
  - code: KEY_EMPTY_INPUT
    description: "There is no key code."
  - code: KEY_UNKNOWN
    description: "The code is not on the drawn keyboard."
faq:
  - question: "Why do some keys do something else?"
    answer: "The operating system takes some shortcuts, such as the Meta key, before the page can."
  - question: "Does it work on a phone?"
    answer: "Only with a physical keyboard attached. Screen keyboards report little."
  - question: "Is what I type recorded?"
    answer: "No. The page remembers only which keys answered, until you reset or close it."
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Key code and printed letter

The code names the position of a key. The letter it types depends on the layout set in your system. On a French AZERTY keyboard the key with the code `KeyQ` types `a`.

The same digit can come from two places, and the test keeps them apart: `Digit1` is in the top row and `Numpad1` is on the number pad. Left and right Shift, Ctrl, Alt and Meta are told apart in the same way.

## Before you decide a key is broken

- Close programs that use global shortcuts, which can take a key before the browser sees it.
- On a laptop, try the key with and without `Fn`.
- Test the key in a second program. If it fails everywhere, try another USB port or charge a wireless keyboard.

## Keyboard troubleshooting

**Several keys at once do not all light.** Many keyboards can report only a few keys together. This is called ghosting.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Key presses are read in your browser and are not sent anywhere.
