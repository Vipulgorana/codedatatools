---
title: 'How to verify a file with a SHA-256 checksum'
description: Check a download against its SHA-256 checksum on Linux, macOS and Windows, find out why two hashes differ, and learn what a match does and does not prove.
topic: security
datePublished: 2026-12-23
dateModified: 2026-12-23
status: published
review:
  status: approved
  reviewer: Founder
  date: 2026-12-23
relatedToolIds: [hash-generator]
---

A checksum is a short fingerprint of a file. Calculate it for the file you downloaded and compare it with the one the publisher shows. If a single byte is different, the two values look nothing alike.

## Calculate the checksum

| System | Command |
| --- | --- |
| Linux | `sha256sum file.zip` |
| macOS | `shasum -a 256 file.zip` |
| Windows PowerShell | `Get-FileHash file.zip` |
| Windows Command Prompt | `certutil -hashfile file.zip SHA256` |

Each prints 64 characters from 0 to 9 and a to f. PowerShell uses capital letters, which makes no difference. For a file up to 10 MiB you can also upload it to the [Hash Generator](/hash-generator), which works in your browser.

## Compare it properly

Do not check only the first and last characters. Let the computer compare. If the publisher offers a file such as `SHA256SUMS`, save it next to the download. On Linux run:

```text
sha256sum -c SHA256SUMS --ignore-missing
```

It prints `file.zip: OK` or `file.zip: FAILED`. In PowerShell, compare the two values directly:

```text
(Get-FileHash file.zip).Hash -eq "paste the expected value here"
```

The answer is `True` or `False`, and capital letters are ignored.

## If they do not match

1. **Compare the length.** 64 characters is SHA-256, 40 is SHA-1, 32 is MD5 and 128 is SHA-512. You may have used another algorithm than the publisher.
2. **Check the file name and version.** The checksum may belong to the build for another system, or to an older release.
3. **Download again.** An interrupted download is a common cause. Look at the file size.
4. **Hash the file as it came.** An archive that was unpacked and packed again has a different checksum, and so has a text file whose [line endings were changed](/guides/line-endings-crlf-lf).

If a new download from the official site still does not match, do not open the file. Tell the publisher.

## What a match proves

It proves that your file is the one the checksum was made from. That protects you from a broken download and from a bad mirror.

It does not prove that the file is harmless. If someone took over the website, they could replace the file and the checksum together. So take the checksum from a different place than the file, such as the project's own site when you download from a mirror.

A signature goes further. Many projects sign their list of checksums with GPG or another tool. You then check that the list was signed with the project's key, and you need that key from a source you trust.

## Which algorithm to choose

For files you publish yourself, use SHA-256. People can create two different files with the same MD5 or SHA-1 value, so those two only help against accidental damage. You can [try this with two short texts](/guides/md5-sha1-sha256).

## Text is a common trap

The checksum of the text `hello` starts with `2cf24dba`. The command `echo hello | sha256sum` gives one that starts with `5891b5b5`, because `echo` adds a line break. Use `printf 'hello' | sha256sum` to hash the text alone.

## References

- [NIST FIPS 180-4: Secure Hash Standard](https://csrc.nist.gov/pubs/fips/180-4/upd1/final)
- [GNU coreutils: sha256sum](https://man7.org/linux/man-pages/man1/sha256sum.1.html)
- [Microsoft: Get-FileHash](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/get-filehash)
- [Microsoft: certutil](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/certutil)
