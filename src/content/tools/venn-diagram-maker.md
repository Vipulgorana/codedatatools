---
headings:
  definition: Two lists, and what they have in common
  steps: How to make a Venn diagram
  examples: Venn diagrams with two and three circles
  options: Settings of the diagram
showExampleSizes: false
definition: |-
  Write each list once. An item that stands in both lists moves into the overlap by itself, so you never have to decide where it goes. With three lists there are seven parts, and the diagram fills all of them.

  It works for a school comparison with five points on each side, and also for two exports with thousands of email addresses. For the long ones, the circles show how many there are and the lists below have every item.
steps:
  - Choose 2 circles or 3 circles and give each one a name.
  - Write or paste one item per line into the list of each circle.
  - If you only know the amounts, select Numbers and enter one for each part.
  - Copy a part as a list, or save the picture with Download PNG or Download SVG.
examples:
  - title: Comparing two animals
    input: |
      Butterflies
      Mostly fly by day
      Antennae end in a knob
      Wings closed at rest
      Four wings with scales
      Start as a caterpillar

      Moths
      Mostly fly at night
      Feathery or thin antennae
      Wings flat at rest
      Four wings with scales
      Start as a caterpillar
    shown: |-
      Butterflies: Mostly fly by day, Antennae end in a knob, Wings closed at rest, Four wings with scales, Start as a caterpillar

      Moths: Mostly fly at night, Feathery or thin antennae, Wings flat at rest, Four wings with scales, Start as a caterpillar
    note: The last two lines are in both lists, so they stand in the middle.
  - title: Who works in which project
    input: |
      Website
      Amara
      Jonas
      Priya
      Tomás

      App
      Jonas
      Mei
      Priya
      Olek

      Support
      Priya
      Olek
      Tomás
      Sara
    shown: |-
      Website: Amara, Jonas, Priya, Tomás

      App: Jonas, Mei, Priya, Olek

      Support: Priya, Olek, Tomás, Sara
    note: Priya is in all three projects. Jonas, Tomás and Olek work in two of them.
options:
  - name: Lists or Numbers
    description: Lists sorts your items into the parts. Numbers draws the amounts you enter.
  - name: In the circles
    description: Items if they fit switches to amounts for long lists. You can also ask for one of the two.
  - name: Colors
    description: The square next to each name. The overlaps mix the colors.
  - name: Background
    description: White, transparent or dark.
  - name: Ignore upper and lower case
    description: 'On by default: Anna and anna are the same item. Spaces at the ends never count.'
errorReference:
  - code: VENN_NEEDS_TWO
    description: There are fewer than two lists.
  - code: VENN_TOO_MANY_CIRCLES
    description: There are more than three lists.
  - code: VENN_TOO_MANY_ITEMS
    description: The lists have more than 20,000 lines together.
  - code: VENN_TOO_LARGE
    description: The lists are larger than 1 MB.
  - code: VENN_ITEMS_HIDDEN
    description: Info. Some items stand only in the lists below the picture.
faq:
  - question: Why are four circles not possible?
    answer: Four circles on paper cannot form all sixteen combinations. It takes ellipses, and few people can read the result. A table with a column for each group is clearer.
  - question: Are the circles drawn to scale?
    answer: No, they always have the same size. To show amounts by size, a bar graph is easier to compare.
  - question: What is the difference to an Euler diagram?
    answer: A Venn diagram shows every possible overlap, even an empty one. An Euler diagram leaves out the empty ones, so circles without shared items would stand apart.
  - question: An item appears twice in my list. Does it count twice?
    answer: No. Each item counts once in a circle, however often you wrote it.
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## Comparing two exports

Say you have the people who opened a newsletter and the people who signed up for an event. Paste both address lists, and the three parts answer three questions: who only read, who only came, and who did both. Copy gives you each list, one item per line, ready for the next program.

If two lists should be equal and you want to see the lines that differ in their place, use [Text Diff](/text-diff). To clean up a single list first, use [Remove Duplicate Lines](/remove-duplicate-lines).

## Venn diagram troubleshooting

**Equal items don't meet in the middle.** They differ in a small way, such as "e-mail" and "email", or a period at the end. Only capital letters and extra spaces are ignored.

**The overlap shows a number I didn't expect.** With three circles, the middle does not count again in the pairs. "A and B, not C" means exactly that.

**The text is small.** All parts use one size, and the longest line in the narrowest part decides it. Shorten that line, and everything grows.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Circles | `2` or `3` |
| All lists together | `1 MB` |

The lists are compared on your device. Names and addresses are not sent to our servers, and nothing you type here is kept after you close the page.
