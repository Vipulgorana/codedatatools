---
title: 'Why GIFs are so large, and how to shrink one'
description: 'The same three seconds took 158 KB as MP4 and 2.9 MB as GIF. Our measurements show what width, frame rate and colors save, and when to use a video.'
topic: images
datePublished: 2026-12-28
dateModified: 2026-12-28
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-28
relatedToolIds: [gif-compressor, video-to-gif, gif-maker, trim-video, mute-video]
---

A GIF stores every frame as a picture. At best it leaves out the spots that stayed the same. A video follows what moves and stores only the difference. That's why three seconds of film can be 18 times larger as a GIF.

Do you have a GIF that is too large? The [GIF Compressor](/gif-compressor) reduces its colors, size and frames, and shows the result before you save it.

## The same clip, twice

We took three seconds each from an animated film and from a real street scene with bicycles, 480 pixels wide:

| Three seconds | MP4, 25 frames a second | GIF, 10 frames a second |
| --- | --- | --- |
| Animated film | 158 KB | 2,873 KB |
| Street scene | 88 KB | 1,598 KB |

The GIF is 18 times larger in both cases, and it shows fewer than half of the frames.

## What each setting saves

All of these are the animated film, made with [Video to GIF](/video-to-gif):

| Change | File size | Compared with the first |
| --- | --- | --- |
| 480 pixels, 10 frames a second | 2,873 KB | |
| 20 frames a second | 5,744 KB | Twice as large |
| 5 frames a second | 1,438 KB | Half |
| 320 pixels wide | 1,381 KB | Half |

- **Length and frame rate** count in full. Half the frames are half the file.
- **Width** counts more than you'd think, because the height shrinks along with it. Two thirds of the width leave less than half of the pixels.

Then we gave the first GIF to the [GIF Compressor](/gif-compressor), which kept its width and all its frames:

| Compression | Animated film | Street scene |
| --- | --- | --- |
| Light | 2,928 KB, a little larger | 1,599 KB, no change |
| Medium | 1,847 KB | 909 KB |
| Strong | 847 KB | 497 KB |

Strong leaves 48 colors. In the film, the grass turned grainy and the sky got spots, while the rabbit still looked fine. For a screen recording with few colors you'd hardly see it. If the file doesn't shrink at Light, it was packed well already.

## In which order to try it

1. Cut it to the one movement that matters. Two or three seconds are often enough.
2. Go down to 10 frames a second. Screen recordings are fine with 5.
3. Make it as wide as it will be shown, and no wider.
4. Reduce the colors last, because that is what people notice first.

## Things that make a GIF grow

- **A moving camera.** Every pixel changes in every frame. If the camera stands still, parts that don't change can be left out.
- **Film grain and dithering.** The dots that imitate missing colors are hard to compress.
- **Fades and gradients.** A frame has at most 256 colors, so a sunset turns into stripes or dots.

## On your own website, use a video

A short video without sound does the same as a GIF, looks better and loads faster. Browsers start it by themselves as long as it is muted:

```html
<video autoplay loop muted playsinline width="480" height="270">
  <source src="demo.mp4" type="video/mp4">
</video>
```

`playsinline` keeps an iPhone from opening it in full screen. Take the sound track out of the file as well, for example with [Mute Video](/mute-video). Give visitors a way to stop a loop that runs longer than five seconds, because movement beside a text makes reading hard for some people.

A GIF is still right where a video isn't accepted, such as in many emails, documents and wikis.

## References

- [W3C: Graphics Interchange Format, version 89a](https://www.w3.org/Graphics/GIF/spec-gif89a.txt)
- [web.dev: Replace animated GIFs with video](https://web.dev/articles/replace-gifs-with-videos)
- [MDN: The video element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video)
- [WCAG 2.2: Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)
