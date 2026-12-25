---
headings:
  definition: What does the size of a word show?
  steps: How to make a word cloud
  examples: A speech and a list
  options: Settings of the cloud
showExampleSizes: false
definition: |-
  How often it occurs in your text. The most frequent word is the largest, and its area, not its height, follows the count. Words such as "the" and "and" are skipped at first, because they would win in almost every text.

  A word cloud is good for a first look at a speech, a set of reviews or the answers to an open question. It does not show what people think about a word, only that they used it.
steps:
  - Paste a text, or upload a .txt or .md file.
  - Select a word in the list under the picture to leave it out.
  - Select New arrangement until you like how the words stand.
  - Choose the colors and the shape, then save the picture with Download PNG or Download SVG.
examples:
  - title: A famous speech
    input: |-
      Four score and seven years ago our fathers brought forth on this continent, a new nation, conceived in Liberty, and dedicated to the proposition that all men are created equal.

      Now we are engaged in a great civil war, testing whether that nation, or any nation so conceived and so dedicated, can long endure. We are met on a great battle-field of that war. We have come to dedicate a portion of that field, as a final resting place for those who here gave their lives that that nation might live. It is altogether fitting and proper that we should do this.

      But, in a larger sense, we can not dedicate, we can not consecrate, we can not hallow this ground. The brave men, living and dead, who struggled here, have consecrated it, far above our poor power to add or detract. The world will little note, nor long remember what we say here, but it can never forget what they did here. It is for us the living, rather, to be dedicated here to the unfinished work which they who fought here have thus far so nobly advanced. It is rather for us to be here dedicated to the great task remaining before us, that from these honored dead we take increased devotion to that cause for which they gave the last full measure of devotion, that we here highly resolve that these dead shall not have died in vain, that this nation, under God, shall have a new birth of freedom, and that government of the people, by the people, for the people, shall not perish from the earth.
    note: The Gettysburg Address, 1863. "Nation" occurs five times, more than any other word that is not skipped.
  - title: A list with numbers
    input: |
      short battery life, 41
      great screen, 35
      too heavy, 22
      fast delivery, 19
      good sound, 17
      hard to repair, 9
      nice colors, 6
    note: When every line ends in a number, the numbers set the size and the lines stay together. That works well for answers you have already sorted into groups.
options:
  - name: Words at most
    description: 25 to 250. Fewer words make a calmer picture with larger letters.
  - name: Colors
    description: Mixed has no meaning. Shades of blue are darker for frequent words. One color prints best.
  - name: Turned words
    description: None, some or half of the words read from bottom to top.
  - name: Shape and Background
    description: Wide, standard or square, on white, transparent or dark.
  - name: Title
    description: Stands above the cloud. Empty leaves it out.
  - name: Leave out
    description: Words you never want to see, such as your company name.
  - name: Skip common words
    description: Covers English, German, Spanish and French.
  - name: Count numbers
    description: Off by default. Turn it on to show years or model numbers.
errorReference:
  - code: CLOUD_NO_WORDS
    description: No words are left after the common ones and yours were taken out.
  - code: CLOUD_TEXT_BROKEN
    description: The text contains half of a character pair.
  - code: CLOUD_TOO_LARGE
    description: The text is larger than 5 MB.
  - code: CLOUD_LIST_FOUND
    description: Info. Every line ends in a number, so nothing was counted.
  - code: CLOUD_WORDS_LEFT_OUT
    description: Info. The rarest words had no room.
faq:
  - question: Are "run" and "running" counted together?
    answer: No, every form is its own word. Upper and lower case are joined, and the spelling you used most often is shown.
  - question: How do I keep two words together?
    answer: Write a list with a number on each line, such as customer service, 12. In running text, a hyphen does not keep words together.
  - question: Can I use the picture commercially?
    answer: Yes. We claim no rights to it and add no watermark. You only need the right to use the text.
  - question: Does it work with Chinese or Japanese?
    answer: Yes. Your browser finds the words in languages without spaces. Common words are not skipped there, so take them out by hand.
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-25
---

## When a word cloud misleads

Long words look more important than short ones with the same count, because they cover more space. Our eyes also start in the middle, wherever that word stands. If the order matters, put the ten most frequent words into a [bar graph](/bar-graph-maker), and keep the cloud for the title page.

Single words lose their sense too: "not good" gives a large "good". Read a few of the original answers before you draw a conclusion.

## Word cloud troubleshooting

**Words from the menu or the footer appear.** They came along when the text was copied from a website. Select them in the list to take them out.

**All words have the same size.** Each one occurs once. That is normal for short texts. Paste more, or give your own numbers.

**A word is missing.** It may be on the list of common words, or beyond the limit under Words at most. Single letters are never shown.

The [Word Counter](/word-counter) shows sentences, characters and reading time of the same text.

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `5 MiB` |
| Updates as you type | Up to `1 MiB` |
| Words in the picture | `250` |

The words are counted and arranged by your browser. Interview answers and reviews stay on your device, and the words you leave out are not stored either.
