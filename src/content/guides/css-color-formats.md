---
title: 'HEX, RGB, HSL or OKLCH: which color format to use'
description: The same color in four CSS formats, what each one is good at, why HSL lightness misleads, and how to build shades that stay readable.
topic: images
datePublished: 2026-12-24
dateModified: 2026-12-31
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds:
  - color-converter
  - image-color-picker
  - color-contrast-checker
  - color-palette-generator
  - css-gradient-generator
---

Use HEX to pass a color from one place to another. Use OKLCH when you build a palette or need a lighter shade. RGB is for programs that ask for three numbers, and HSL is still fine for a quick change by hand.

Do you have a color in one of these formats? The [Color Converter](/color-converter) gives you the other three.

## One blue, four ways

| Format | The same color |
| --- | --- |
| HEX | `#2563eb` |
| RGB | `rgb(37, 99, 235)` |
| HSL | `hsl(221.2, 83.2%, 53.3%)` |
| OKLCH | `oklch(54.61% 0.2152 262.88)` |

HEX and RGB are the same three numbers for red, green and blue. HEX writes them in base 16, so `25` is 37, `63` is 99 and `eb` is 235. Changing between the two loses nothing.

HSL and OKLCH describe a color as a person would: which hue, how strong and how light. They differ in what they mean by light.

## Why HSL lightness misleads

HSL calculates lightness from the red, green and blue numbers. It does not ask how bright the result looks. Pure yellow and pure blue show the problem:

| Color | HSL lightness | OKLCH lightness | Contrast on white |
| --- | --- | --- | --- |
| Yellow `#ffff00` | 50% | 96.8% | 1.07:1 |
| Blue `#0000ff` | 50% | 45.2% | 8.59:1 |

For HSL both are equally light. On a white page, the yellow text cannot be read and the blue text can. OKLCH gives them the numbers you would expect from looking at them.

## Making shades

In OKLCH, keep the last number, the hue, and change the first:

```css
:root {
  --blue-light: oklch(90% 0.04 262.88);
  --blue: oklch(54.61% 0.2152 262.88);
  --blue-dark: oklch(35% 0.12 262.88);
}
```

The middle number, the chroma, is the strength. Very light and very dark colors cannot be strong, so lower it at both ends.

## Colors that HEX cannot hold

HEX, RGB and HSL describe the colors of sRGB, the range of older screens. Many phones and laptops can show stronger greens and reds. OKLCH can name those too. If you convert such a color to HEX, it has to be replaced by the closest one that fits. For example, `oklch(70% 0.3 150)` becomes `#00be58`.

On an ordinary screen the browser does a similar replacement by itself, so your page still works.

## Half-transparent colors

All four can carry a value for transparency. This is the blue at 50%:

- `#2563eb80`
- `rgb(37 99 235 / 0.5)`
- `hsl(221.2 83.2% 53.3% / 0.5)`
- `oklch(54.61% 0.2152 262.88 / 0.5)`

In HEX the last two digits are the transparency, from `00` to `ff`. The value `80` is 128 of 255, so about half. The older form with commas, `rgba(37, 99, 235, 0.5)`, still works in every browser.

## Check the contrast every time

No format guarantees that text can be read. The accessibility guidelines WCAG ask for a contrast of at least 4.5:1 for normal text at level AA. On white, the gray `#767676` passes with 4.54:1 and the slightly lighter `#777777` fails with 4.47:1. You cannot see that difference, so measure it.

The [Color Converter](/color-converter) shows all four formats and the contrast against your background. If you only have a picture of the color, start with the [Image Color Picker](/image-color-picker).

## References

- [W3C: CSS Color Module Level 4](https://www.w3.org/TR/css-color-4/)
- [MDN: oklch()](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/oklch)
- [W3C: WCAG 2.2, contrast (minimum)](https://www.w3.org/TR/WCAG22/#contrast-minimum)
