---
headings:
  definition: What the three digits stand for
  steps: How to work out a mode
  examples: Four modes you will meet
showExampleSizes: false
definition: |-
  The first digit is for the owner of the file, the second for its group and the third for everyone else. Each digit is a sum: 4 for reading, 2 for writing, 1 for executing. So 7 is everything, 5 is read and execute, and 0 is nothing.

  Tick the boxes to build a mode, or type one you found and see what it allows.
steps:
  - Tick what the owner, the group and others may do, or type a mode in the field.
  - You can enter 755, the letters from ls -l such as -rw-r--r--, or u=rwx,go=rx.
  - Copy the command and put the name of your file in place of file.
examples:
  - title: A program or a public folder
    input: '755'
    note: 'Everyone can use it, and only the owner can change it.'
  - title: What ls -l shows for a normal file
    input: '-rw-r--r--'
    note: 'The first character is the type of the file. A dash is a file, d is a folder and l is a link.'
  - title: A folder shared by a team
    input: '2775'
    note: 'The 2 in front makes new files belong to the group of the folder, so that colleagues can edit them.'
options: []
errorReference:
  - code: CHMOD_EMPTY_INPUT
    description: No mode was entered.
  - code: CHMOD_INVALID_MODE
    description: The text is not a number with three or four digits from 0 to 7, nine letters, or a form such as u=rwx,go=rx.
  - code: CHMOD_RELATIVE_MODE
    description: A mode with + or - changes what a file already has, so there is no single answer without the file.
faq:
  - question: What does chmod 777 do?
    answer: 'It lets every user of the machine read, change and run the file. It is rarely the right fix. If a web server can''t write to a folder, make the server the owner with chown instead.'
  - question: Why do folders need execute?
    answer: 'For a folder, execute means that you may go into it. With read alone you see the names of the files but can''t open them.'
  - question: Which mode does an SSH key need?
    answer: '600 for the private key and 700 for the .ssh folder. SSH refuses a private key that other users can read.'
  - question: What is the umask row?
    answer: 'The umask takes rights away from new files and folders. The value shown gives new folders the mode you entered. New files get the same without execute.'
relatedGuideIds: [chmod-644-755]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Common modes

| Mode | Letters | Typical use |
| --- | --- | --- |
| 644 | `rw-r--r--` | Web pages, settings, most files |
| 755 | `rwxr-xr-x` | Folders, scripts and programs |
| 600 | `rw-------` | Private keys, files with passwords |
| 700 | `rwx------` | A private folder |
| 664 | `rw-rw-r--` | Files a team edits |
| 1777 | `rwxrwxrwt` | Shared folders such as /tmp |

## Files and folders in one go

`chmod -R 755 site` also makes every text file executable. To give folders 755 and files 644, use `find`:

```sh
find site -type d -exec chmod 755 {} +
find site -type f -exec chmod 644 {} +
```

## Chmod troubleshooting

**Operation not permitted.** Only the owner of a file and root can change its mode. Check the owner with `ls -l`.

**Permission denied, although the file has 644.** One of the folders above it can't be entered. `namei -l /path/to/file` lists the rights of each folder on the way.

**The mode doesn't change.** Drives formatted as FAT, exFAT or NTFS don't store Unix permissions, so chmod has no effect on them, even if it reports no error.

**There is a capital S or T.** `rwSr--r--` means that the special bit is set but execute isn't. That is nearly always a mistake.

The digits are octal numbers. The [Number Base Converter](/number-base-converter) shows the same value in binary, where each 1 is one permission.

## Limits and data handling<span id="limits-and-resource-protection"></span>

The page works out one mode at a time and doesn't touch any file. The mode is not sent to our servers. Access control lists (the + after the letters) and Windows permissions are not covered.
