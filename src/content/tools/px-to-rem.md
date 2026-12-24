---
headings:
  definition: 'One rem is the font size of the page'
  steps: 'Convert pixels to rem'
  examples: 'Two conversions'
  options: 'Settings'
showExampleSizes: false
definition: |-
  A rem is the font size of the html element. In all common browsers that is 16 px, so 24 px is 1.5rem. If somebody sets a larger font in their browser, everything in rem grows with it, and everything in px stays small.

  Type a size with its unit and you get the others. You can also paste a whole list.
steps:
  - 'Type a size, such as 24px or 1.5rem. A number without a unit counts as px.'
  - 'For several sizes, separate them with spaces, commas or new lines.'
  - 'Change the root font size if your CSS sets another one on html.'
  - 'Copy a single value or a whole column.'
examples:
  - title: 'A headline'
    input: '36px'
    note: '36 divided by 16 is 2.25. Tailwind counts in steps of a quarter rem, so the same distance is p-9 there.'
  - title: 'A site with a root size of 10 px'
    shown: '1.4rem, with a root font size of 10 px'
    input: 'value=1.4rem root=10'
    note: 'Some style sheets set html { font-size: 62.5% }, which is 10 px. Then 1.4rem is 14 px and not 22.4.'
options:
  - name: 'Root font size'
    description: '16 by default. Enter another value only if your CSS changes the font size of html.'
  - name: 'Units'
    description: 'px, rem, em, pt and %. em and % are counted from the root size here.'
errorReference:
  - code: PX_EMPTY_INPUT
    description: 'There is no size to convert.'
  - code: PX_INVALID_VALUE
    description: 'This is not a number with px, rem, em, pt or %.'
  - code: PX_INVALID_ROOT
    description: 'The root font size is not between 1 and 200 pixels.'
faq:
  - question: 'When should I still use px?'
    answer: 'For lines that should stay thin, such as a 1px border, and for small shadows. Font sizes, spacing around text and the width of a text column work better in rem.'
  - question: 'What is the difference between rem and em?'
    answer: 'rem always looks at the html element, and em at the element itself. An em inside a small element is smaller. That helps for the padding of a button that should grow with its label.'
  - question: 'Do media queries follow my html font size?'
    answer: 'No. In a media query, rem means the font size of the browser settings, usually 16 px, whatever your CSS says.'
  - question: 'Is the 62.5% trick a good idea?'
    answer: 'It makes the numbers easy, but every component you add from elsewhere expects 16 px and comes out too small. With calc(24rem / 16) or a build tool you get round numbers without it.'
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Common sizes

With a root size of 16 px:

| px | rem | Tailwind text |
| --- | --- | --- |
| 12 | 0.75 | `text-xs` |
| 14 | 0.875 | `text-sm` |
| 16 | 1 | `text-base` |
| 18 | 1.125 | `text-lg` |
| 20 | 1.25 | `text-xl` |
| 24 | 1.5 | `text-2xl` |
| 30 | 1.875 | `text-3xl` |
| 36 | 2.25 | `text-4xl` |

## REM troubleshooting

**Everything is too small.** Another style sheet sets a font size on `html`. Look at the html element in the developer tools and enter that size here.

**Text doesn't grow when I change the browser font.** `html { font-size: 16px }` switches that off. Use `100%` or leave the line out.

**The size is right but the text is cut.** The box around it has a fixed height in px. Remove the height, or set `min-height` in rem.

## Limits and data handling<span id="limits-and-resource-protection"></span>

The page calculates while you type, and nothing is sent or stored. Results have at most four decimals. Up to 1,000 sizes are converted at once.
