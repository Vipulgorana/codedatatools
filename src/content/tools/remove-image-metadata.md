---
headings:
  definition: What a photo says about you
  steps: How to remove the data from a photo
  examples: Places as the camera writes them
  options: What is removed and what stays
showExampleSizes: false
definition: |-
  A photo from a phone often holds more than the picture: where you stood, when you pressed the button, and which device you used. Anyone who gets the original file can read it.

  Add your photos to see what's inside. The copy you download has the same pixels and none of those notes.
steps:
  - Choose, drop or paste your photos.
  - Read the list under each file. It shows what was found.
  - Download the clean copy, or all of them in a ZIP file.
  - Share the new file and keep the original for yourself.
examples:
  - title: A spot in Paris
    input: |-
      latitude=48 51 30 N
      longitude=2 17 40 E
    shown: 48° 51′ 30″ north, 2° 17′ 40″ east
  - title: A spot south of the equator
    input: |-
      latitude=33 51 25 S
      longitude=151 12 55 E
    shown: 33° 51′ 25″ south, 151° 12′ 55″ east
    note: South and west are written with a minus.
options:
  - name: Removed
    description: GPS position, camera and lens, serial number, date, software, author, captions, comments, and XMP and IPTC blocks. Video or other data added after the picture goes too.
  - name: Kept
    description: The pixels, the color profile and, if needed, the single note that says which way up the photo is.
errorReference:
  - code: METADATA_NOT_A_PLACE
    description: A place in the example is not written as degrees, minutes, seconds and a letter.
faq:
  - question: Does removing the data lower the quality?
    answer: No. The compressed picture is copied as it is.
  - question: Do social networks remove it anyway?
    answer: Many large ones do on their public pages. E-mail, file transfers, forums and chats set to send the original usually don't.
  - question: Can I put the data back?
    answer: Not into the copy. Your original file is not changed.
  - question: What about HEIC photos from an iPhone?
    answer: This page can't read them. HEIC to JPG makes a JPEG without the place, camera and date.
relatedGuideIds:
  - check-file-not-uploaded
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Before you sell or post something

A picture of a bike for sale, taken in your driveway, can carry your address to strangers. Check it here first. Look at the picture itself too: street signs, license plates and reflections give away places just as well. Cover them with [Crop Image](/crop-image) or [Blur Image](/blur-image).

For documents, [Edit PDF Metadata](/edit-pdf-metadata) does a similar job.

## Metadata troubleshooting

**Nothing was found.** Screenshots and pictures from messengers often have no data left.

**The photo turned on its side in an old program.** That program ignores the turning note. Save it upright with [Rotate Image](/rotate-image).

**The file barely got smaller.** The notes take little room. Only an attached video or large thumbnail makes a difference.

## Limits and privacy<span id="limits-and-resource-protection"></span>

Up to `30` JPEG, PNG or WebP files of `50 MB` each. They are read and cleaned in your browser and are not sent to our servers.
