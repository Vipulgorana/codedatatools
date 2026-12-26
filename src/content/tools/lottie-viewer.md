---
headings:
  definition: "What is in a Lottie file"
  steps: "Play a Lottie animation"
  examples: "Two small animations to try"
  options: "Controls"
showExampleSizes: false
definition: "Designers export animations from After Effects, Figma and similar programs as Lottie, a JSON file that lists shapes and how they move. Apps and websites draw it, but in a text editor you only see numbers.\n\nOpen the file here to watch it, slow it down, look at a single frame or save that frame as a picture."
steps:
  - "Select Choose animation, or drop a .json file on the page. It starts playing."
  - "Drag the bar under the animation to stop at a frame."
  - "Pick a background and a size, then select Save frame as PNG."
examples:
  - title: "A bouncing ball"
    input: "{\"v\":\"5.7.4\",\"nm\":\"Bouncing ball\",\"fr\":60,\"ip\":0,\"op\":60,\"w\":200,\"h\":200,\"assets\":[],\"layers\":[{\"ind\":1,\"ty\":4,\"nm\":\"Ball\",\"ip\":0,\"op\":60,\"st\":0,\"ks\":{\"o\":{\"a\":0,\"k\":100},\"r\":{\"a\":0,\"k\":0},\"p\":{\"a\":1,\"k\":[{\"t\":0,\"s\":[100,45,0],\"i\":{\"x\":0.8,\"y\":0.9},\"o\":{\"x\":0.6,\"y\":0}},{\"t\":30,\"s\":[100,150,0],\"i\":{\"x\":0.4,\"y\":1},\"o\":{\"x\":0.2,\"y\":0.1}},{\"t\":60,\"s\":[100,45,0]}]},\"a\":{\"a\":0,\"k\":[0,0,0]},\"s\":{\"a\":0,\"k\":[100,100,100]}},\"shapes\":[{\"ty\":\"gr\",\"it\":[{\"ty\":\"el\",\"p\":{\"a\":0,\"k\":[0,0]},\"s\":{\"a\":0,\"k\":[50,50]}},{\"ty\":\"fl\",\"c\":{\"a\":0,\"k\":[0.06,0.51,0.62,1]},\"o\":{\"a\":0,\"k\":100}},{\"ty\":\"tr\",\"p\":{\"a\":0,\"k\":[0,0]},\"a\":{\"a\":0,\"k\":[0,0]},\"s\":{\"a\":0,\"k\":[100,100]},\"r\":{\"a\":0,\"k\":0},\"o\":{\"a\":0,\"k\":100}}]}]},{\"ind\":2,\"ty\":4,\"nm\":\"Shadow\",\"ip\":0,\"op\":60,\"st\":0,\"ks\":{\"o\":{\"a\":0,\"k\":100},\"r\":{\"a\":0,\"k\":0},\"p\":{\"a\":0,\"k\":[100,182,0]},\"a\":{\"a\":0,\"k\":[0,0,0]},\"s\":{\"a\":1,\"k\":[{\"t\":0,\"s\":[40,40,100],\"i\":{\"x\":[0.8],\"y\":[0.9]},\"o\":{\"x\":[0.6],\"y\":[0]}},{\"t\":30,\"s\":[100,100,100],\"i\":{\"x\":[0.4],\"y\":[1]},\"o\":{\"x\":[0.2],\"y\":[0.1]}},{\"t\":60,\"s\":[40,40,100]}]}},\"shapes\":[{\"ty\":\"gr\",\"it\":[{\"ty\":\"el\",\"p\":{\"a\":0,\"k\":[0,0]},\"s\":{\"a\":0,\"k\":[60,10]}},{\"ty\":\"fl\",\"c\":{\"a\":0,\"k\":[0.6,0.65,0.7,1]},\"o\":{\"a\":0,\"k\":100}},{\"ty\":\"tr\",\"p\":{\"a\":0,\"k\":[0,0]},\"a\":{\"a\":0,\"k\":[0,0]},\"s\":{\"a\":0,\"k\":[100,100]},\"r\":{\"a\":0,\"k\":0},\"o\":{\"a\":0,\"k\":100}}]}]}]}"
    note: "Select Sample in the tool to see it move."
  - title: "A loading ring"
    input: "{\"v\":\"5.7.4\",\"nm\":\"Loading ring\",\"fr\":30,\"ip\":0,\"op\":45,\"w\":120,\"h\":120,\"assets\":[],\"layers\":[{\"ind\":1,\"ty\":4,\"nm\":\"Ring\",\"ip\":0,\"op\":45,\"st\":0,\"ks\":{\"o\":{\"a\":0,\"k\":100},\"r\":{\"a\":1,\"k\":[{\"t\":0,\"s\":[0],\"i\":{\"x\":[1],\"y\":[1]},\"o\":{\"x\":[0],\"y\":[0]}},{\"t\":45,\"s\":[360]}]},\"p\":{\"a\":0,\"k\":[60,60,0]},\"a\":{\"a\":0,\"k\":[0,0,0]},\"s\":{\"a\":0,\"k\":[100,100,100]}},\"shapes\":[{\"ty\":\"gr\",\"it\":[{\"ty\":\"el\",\"p\":{\"a\":0,\"k\":[0,0]},\"s\":{\"a\":0,\"k\":[80,80]}},{\"ty\":\"tm\",\"s\":{\"a\":0,\"k\":0},\"e\":{\"a\":0,\"k\":70},\"o\":{\"a\":0,\"k\":0}},{\"ty\":\"st\",\"c\":{\"a\":0,\"k\":[0.18,0.38,0.93,1]},\"o\":{\"a\":0,\"k\":100},\"w\":{\"a\":0,\"k\":10},\"lc\":2,\"lj\":2},{\"ty\":\"tr\",\"p\":{\"a\":0,\"k\":[0,0]},\"a\":{\"a\":0,\"k\":[0,0]},\"s\":{\"a\":0,\"k\":[100,100]},\"r\":{\"a\":0,\"k\":0},\"o\":{\"a\":0,\"k\":100}}]}]}]}"
    note: "Copy this and select Paste in the tool. The ring turns once in one and a half seconds."
options:
  - name: "Speed"
    description: "From a quarter of the normal speed to three times as fast. The file stays the same."
  - name: "Background"
    description: "None shows a checkerboard and saves a PNG with a transparent background. A color goes into the PNG too."
  - name: "Repeat"
    description: "Turn it off to stop on the last frame."
  - name: "PNG size"
    description: "The size of the animation, or two or four times that. Shapes stay sharp when they are larger."
errorReference:
  - code: LOTTIE_EMPTY
    description: "The file or the pasted text is empty."
  - code: LOTTIE_ZIPPED
    description: "A .lottie file is a packed folder. Download the animation as Lottie JSON instead."
  - code: LOTTIE_TOO_LARGE
    description: "The file is larger than 10 MiB."
  - code: LOTTIE_BAD_JSON
    description: "The text is not valid JSON, often because it was cut off."
  - code: LOTTIE_NOT_ANIMATION
    description: "Valid JSON without the size, frame rate and layers of an animation."
  - code: LOTTIE_BAD_SIZE
    description: "The size, frame rate or length is zero or far too large."
  - code: LOTTIE_TOO_COMPLEX
    description: "More than 20,000 layers or 1,000 copies, or a part that contains itself."
  - code: LOTTIE_MISSING_IMAGES
    description: "Pictures are stored in other files, so their places stay empty."
  - code: LOTTIE_NOT_PLAYED
    description: "The file uses expressions, 3D cameras, sound or data files, which are left out."
  - code: LOTTIE_DEVICE_FONTS
    description: "The letters are not in the file, so text can look different."
faq:
  - question: "Can I turn the animation into a GIF or a video?"
    answer: "Not here yet. You can save single frames as PNG and join them with GIF Maker."
  - question: "Does it open .lottie files?"
    answer: "No, only Lottie JSON. A .lottie file is a ZIP archive with that JSON inside, and most libraries offer both downloads."
  - question: "Why did my file open as data in another program?"
    answer: "Because it ends in .json, like settings and exports do. Nothing in the name says that it is an animation."
  - question: "Can someone else see an animation I open here?"
    answer: "No. Your browser reads and draws it, and it is not uploaded to our servers."
relatedGuideIds:
  - open-json-file
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-26
---

## Will it look the same in my app?

Usually, but check it there before you ship. This page draws with lottie-web, the player made for websites. The iOS and Android players support slightly different effects.

Two things are left out here on purpose. Expressions are small programs inside the file, and this page never runs code from a file you open. Pictures at other web addresses are not loaded either. A message tells you when a file has one of these.

## Lottie troubleshooting

**Pictures are missing.** The export put them into a separate folder. Export again with the images included in the JSON.

**The letters look wrong.** The file only names its font. Turn the text into shapes before exporting, or export it with its glyphs.

**Nothing moves.** Your device may be set to reduce motion, and then the animation waits until you select **Play**. If the bar shows `1 / 1`, the file has a single frame.

**It says the JSON holds data.** You opened another kind of JSON. Look at it in the [JSON Viewer](/json-viewer).

## Limits and privacy<span id="limits-and-resource-protection"></span>

| Limit | Value |
| --- | --- |
| Input size | `10 MiB` |
| Layers | `20,000` |
| Longest side of a PNG | `8,000 px` |

The animation is read and drawn on your device. It is not sent anywhere and not kept after you leave the page.
