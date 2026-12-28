---
title: 'Send a video by email when it is too large'
description: 'Most mailboxes stop at 20 or 25 MB. See which picture size fits by length, why a ZIP does not help, and when a link beats a smaller copy.'
topic: files
datePublished: 2026-12-28
dateModified: 2026-12-28
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-28
relatedToolIds: [compress-video, trim-video, resize-video, mute-video, zip-maker]
---

Cut the video to the part that matters, then make a copy of about 14 MB. That gets through almost every mailbox. If the picture has to stay sharp, or the video runs longer than about five minutes, send a link instead.

[Compress Video](/compress-video) makes the copy in your browser. You type the size you want, and it works out the rest.

## How large an attachment can be

| Mailbox | Limit | Above it |
| --- | --- | --- |
| Gmail, personal account | 25 MB | Gmail puts the file on Google Drive and sends a link |
| Outlook with an Outlook.com or Gmail account | 20 MB for the message and its files | The message isn't sent |
| Outlook with Exchange, as in many companies | 10 MB unless the company changed it | The message isn't sent |
| iCloud Mail | 20 MB for the message | Up to 5 GB with Mail Drop turned on |

The mailbox of the other person has a limit too, and you usually can't see it. A video that leaves Gmail at 24 MB can still bounce at a company.

## Why 14 MB and not 20

Email was made for text, so a mail program turns an attachment into letters and digits before it sends it. Every 57 bytes become a line of 76 characters and a line break. The file grows by about 37% on the way.

A 14 MB video is therefore about 19 MB inside the message, which is just below 20. For a company mailbox with 10 MB, aim for 7.

## What fits into 14 MB

The length decides how good the video can look. These are the picture sizes that our compressor chooses for a Full HD video:

| Length | Picture | What to expect |
| --- | --- | --- |
| 30 seconds | 1920 × 1080 | Close to the original |
| 1 minute | 1280 × 720 | Good on a phone and a laptop |
| 2 minutes | 854 × 480 | Fine on a phone |
| 3 minutes | 854 × 480 | Soft when much is moving |
| 5 minutes | 640 × 360 | Faces yes, small text no |
| 10 minutes | 640 × 360 | Blurry, better as a link |
| 20 minutes | Refused | Send a link |

A person talking in front of a wall stands these sizes well. Sport, water and leaves need about twice the room.

We also tried it with a real clip: 30 seconds of an animated film, 1280 × 720 pixels, 31.4 MB. We asked for 5 MB and got 4.4 MB at 854 × 480. Next to the original, the blades of grass were softer. The faces looked the same.

## Make it smaller in this order

1. **Trim it.** Half the length is about half the size, and nothing gets blurry. [Trim Video](/trim-video) keeps the part between two times.
2. **Compress it to a size.** Enter 14 on [Compress Video](/compress-video). It plays the video while it records the copy, so two minutes of video take two minutes. Leave the tab open.
3. **Play the copy before you send it**, with the sound on.

Removing the sound saves little. At 14 MB for two minutes, the sound is about a tenth of the file. [Mute the video](/mute-video) if nobody should hear it, not to save space.

If your browser hands you a file that ends in `.webm`, ask yourself who will open it. Phones and browsers play it, but some older programs don't. A browser that can record MP4 gives you an `.mp4` file.

## A ZIP file does not help

We put a 1,056 KB video into a ZIP file, and it came out at 1,054 KB. A video is compressed already, so there is nothing left to squeeze. The guide on [why a ZIP file is hardly smaller](/guides/zip-not-smaller) shows the same for photos and music.

## When a link is better

Upload the original to Google Drive, OneDrive, Dropbox or iCloud and send the link. The other person gets the full quality, and you can take the file down later. Check who may open it: "anyone with the link" is easy, and also works for everybody the link is forwarded to.

## On the command line

If you have [ffmpeg](https://ffmpeg.org/), this makes an MP4 of 480 lines that fits a set size:

```bash
ffmpeg -i holiday.mp4 -vf scale=-2:480 -c:v libx264 -b:v 550k -maxrate 550k -bufsize 1100k -c:a aac -b:a 96k small.mp4
```

For your own number, take the size in MB times 7,600, divide it by the length in seconds, and subtract 96 for the sound. For 14 MB and 165 seconds that gives about 550.

## References

- [Google: Send attachments with your Gmail message](https://support.google.com/mail/answer/6584?hl=en)
- [Microsoft: Reduce attachment size to send large files with Outlook](https://support.microsoft.com/en-us/outlook/reduce-attachment-size-to-send-large-files-with-outlook)
- [Apple: Mailbox size and message sending limits in iCloud](https://support.apple.com/102198)
- [RFC 2045: Base64 in email](https://www.rfc-editor.org/rfc/rfc2045#section-6.8)
