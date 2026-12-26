---
headings:
  definition: Your picture, your words
  steps: How to add text to a picture
  examples: How long captions wrap
  options: Text, style and place
showExampleSizes: false
definition: |-
  Upload any picture, type a line for the top and one for the bottom, and save it. The classic look is white capitals with a black outline, and a plain style serves for ordinary captions.
  
  Nothing is added to your picture except your own text, so there is no watermark.
steps:
  - Choose, drop or paste a picture.
  - Type the Top text and the Bottom text. Empty a field to leave it out.
  - Change Style, Size or Color if you like.
  - Download the result.
examples:
  - title: Two lines of a meme
    input: |-
      image=800x800
      top=me at 9 am
      bottom=me after the third coffee
      size=10
    shown: Square picture of 800 × 800 px, Size 10%
  - title: A long caption
    input: |-
      image=800x600
      top=when you fix one small bug and the whole test suite starts failing for no reason
      size=10
    shown: Picture of 800 × 600 px, one long Top text
    note: Long text breaks into lines by itself and shrinks before it covers the picture.
  - title: A label under a photo
    input: |-
      image=1600x900
      bottom=Team dinner, Lisbon
      size=6
    shown: Photo of 1600 × 900 px, only Bottom text, Size 6%
options:
  - name: Top text, Bottom text
    description: Centered at the edges of the picture.
  - name: More text
    description: A third caption that you place with the two percentages across and down.
  - name: Style
    description: Meme writes capitals with an outline, Plain writes as typed, and the strip puts a colored bar behind each line.
  - name: Size (%)
    description: Height of the letters compared with the shorter side of the picture.
  - name: Color
    description: Color of the letters. The outline or strip takes black or white to match.
errorReference:
  - code: CAPTION_NO_TEXT
    description: All three text fields are empty.
faq:
  - question: Are meme templates included?
    answer: No. You bring the picture, which also keeps you clear about who may use it.
  - question: Can I write on several pictures at once?
    answer: Yes. Every picture in the list gets the same text, and Download all gives them as a ZIP.
  - question: Which font is used?
    answer: Impact where your device has it, and a similar bold font where it does not.
relatedGuideIds: []
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-27
---

## Captions that stay readable

Short lines read best on a phone screen, where most pictures are seen. Keep a meme to about eight words per line, and raise Size if the picture will be shown small.

On a busy photo, choose the colored strip. To add a small copyright line instead of a caption, use [Watermark Image](/watermark-image).

## Meme text troubleshooting

**The text covers a face.** Lower Size, or leave Top text empty and place the line with More text.

**The letters look different on a friend's phone.** The font is taken from the device that makes the picture. The saved file looks the same everywhere.

**An animated GIF stopped moving.** Only the first frame is used. The result is a still picture.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Up to `30` pictures, each at most `50 MB` and 50 million pixels. The text is drawn in your browser. Neither the picture nor the words are sent to us or stored.
