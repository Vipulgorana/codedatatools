---
headings:
  definition: Does a QR code ever stop working?
  steps: How to make a QR code
  examples: Two codes and their size
  options: Settings that decide whether it scans
showExampleSizes: false
definition: |-
  Not one from this page. The link or text itself is drawn into the squares, so there's no account behind it, no scan limit and nothing that can run out. It works for as long as the address in it does.

  Services that sell "dynamic" codes put their own short link into the picture. That lets them count scans, and it also means the code dies with the subscription.
steps:
  - Choose Link or text, Wi-Fi or Contact, and fill in the fields.
  - Change the colors if you like. A warning appears when phones may have trouble with them.
  - Scan the code on the screen with your own phone.
  - Download SVG for anything that will be printed, or PNG for a website, a slide or a chat.
examples:
  - title: The link on a table card
    input: https://example.com/menu
    note: 'Short links make small codes. The same card with a 200-character tracking link would need more than twice as many squares.'
  - title: Wi-Fi for guests
    input: 'WIFI:T:WPA;S:Guest;P:blue-kettle-42;;'
    shown: Network Guest, WPA, password blue-kettle-42
    note: 'A phone that reads this offers to join the network, so nobody has to type the password.'
options:
  - name: Error correction
    description: 'How much of the code can be dirty or missing and still be read: about 7% for Low, 15% for Medium, 25% for High and 30% for Highest. More correction needs more squares.'
  - name: Margin
    description: The empty border, counted in squares. The standard asks for 4. Choose less only when the page around the code is already plain.
  - name: Picture size
    description: Width of the PNG. Each square gets a whole number of pixels so that its edges stay sharp, which can make the picture a little smaller or larger than you chose.
  - name: Code color and Background
    description: Keep the code darker than the background. No background leaves the picture transparent.
errorReference:
  - code: QR_EMPTY_INPUT
    description: There is nothing to put into the code yet.
  - code: QR_TOO_LONG
    description: The text does not fit into the largest QR code at this error correction.
  - code: QR_NO_NETWORK_NAME
    description: A Wi-Fi code needs the name of the network.
  - code: QR_SHORT_PASSWORD
    description: WPA passwords have at least 8 characters.
  - code: QR_LARGE_SYMBOL
    description: 'Info. The code has so many squares that a small print will be hard to scan.'
  - code: INPUT_INVALID_UNICODE
    description: The text contains half of a character pair, usually from an emoji that was cut in two.
faq:
  - question: How large should I print it?
    answer: 'About a tenth of the distance it is scanned from. A code on a table is fine at 2 to 3 cm. A poster read from two meters away needs about 20 cm.'
  - question: Can I change the link after printing?
    answer: 'No, the link is part of the picture. If it may change, put an address of your own in the code, such as example.com/menu, and redirect that page later.'
  - question: How much text fits?
    answer: 'Up to 2,953 bytes at Low, or 7,089 characters if there are only digits. In practice, stay under about 300 characters or people will have to hold their phone very still.'
  - question: Is the Wi-Fi password hidden in the code?
    answer: 'No. Anyone who scans or photographs it can read the password as text, so use a guest network.'
relatedGuideIds: [qr-code-logo-size]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## PNG or SVG?

An SVG has no pixels. It stays sharp on a business card and on a banner, and print shops can open it. A PNG works everywhere else, including places that refuse SVG such as most chat apps and social networks. If you need a PNG in an exact size, download the SVG and set the width in [SVG to PNG](/svg-to-png).

## QR code troubleshooting

**The phone sees nothing.** Look at the colors first. A light code on a dark background fails in some scanner apps, and so does yellow on white. Then check that the border wasn't cropped.

**It works on the screen but not on paper.** The print is too small for the number of squares, or the paper is glossy and reflects. Shorten the link, or print the code larger.

**The phone shows the link as text.** The address needs its beginning, `https://`. Without it some phones offer a web search instead.

**A logo in the middle broke it.** This page doesn't add logos. If you put one on top yourself, choose Highest and cover no more than a small part of the center, never the three large squares in the corners.

**Guests can't join the Wi-Fi.** Capital letters count in the network name. If the router hides its name, tick **Hidden network**.

## Limits and privacy<span id="limits-and-resource-protection"></span>

The code is drawn on your device, and the link, password or contact is not sent to our servers. The largest QR code has 177 squares on each side. This page doesn't make dynamic codes or count scans. To read a code from a picture, use the [QR Code Scanner](/qr-code-scanner).
