---
title: 'CIDR cheat sheet: subnet masks and sizes'
description: A table from /8 to /32 with masks and host counts, how to find where a block starts, what AWS, Azure and Google Cloud keep, and ranges to avoid.
topic: time
datePublished: 2026-12-24
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [subnet-calculator, number-base-converter]
---

The number after the slash says how many of the 32 bits are fixed. A /24 leaves 8 bits, which is 256 addresses. Each step down doubles the network: a /23 has 512, a /22 has 1,024.

For the first and last address of your own network, type it into the [Subnet Calculator](/subnet-calculator), for example `172.16.40.9/21`.

| Prefix | Mask | Usable addresses |
| --- | --- | --- |
| /32 | 255.255.255.255 | 1 of 1 |
| /31 | 255.255.255.254 | 2 of 2 |
| /30 | 255.255.255.252 | 2 of 4 |
| /29 | 255.255.255.248 | 6 of 8 |
| /28 | 255.255.255.240 | 14 of 16 |
| /27 | 255.255.255.224 | 30 of 32 |
| /26 | 255.255.255.192 | 62 of 64 |
| /25 | 255.255.255.128 | 126 of 128 |
| /24 | 255.255.255.0 | 254 of 256 |
| /23 | 255.255.254.0 | 510 of 512 |
| /22 | 255.255.252.0 | 1,022 of 1,024 |
| /21 | 255.255.248.0 | 2,046 of 2,048 |
| /20 | 255.255.240.0 | 4,094 of 4,096 |
| /19 | 255.255.224.0 | 8,190 of 8,192 |
| /18 | 255.255.192.0 | 16,382 of 16,384 |
| /17 | 255.255.128.0 | 32,766 of 32,768 |
| /16 | 255.255.0.0 | 65,534 of 65,536 |
| /12 | 255.240.0.0 | 1,048,574 of 1,048,576 |
| /8 | 255.0.0.0 | 16,777,214 of 16,777,216 |

Two addresses are not for devices: the first names the network and the last is the broadcast address. A /31 is the exception. It is meant for a link between two routers, and both ends are usable.

## Where does a block start?

Subtract the last mask number that isn't 0 from 256. That is the step. For a /26 it is 256 − 192 = 64, so the blocks start at .0, .64, .128 and .192. The address 192.168.1.100 lies between .64 and .128, so it belongs to 192.168.1.64/26.

For a /22 the step is 256 − 252 = 4, and it applies to the third number: 10.0.0.0, 10.0.4.0, 10.0.8.0. This is why 10.0.2.0/22 isn't a network. It is an address in the middle of 10.0.0.0/22. Some programs correct that without a word, and others refuse it.

## The cloud keeps a few more

| Provider | Kept in each subnet | Usable in a /28 |
| --- | --- | --- |
| AWS | The first 4 and the last | 11 |
| Azure | The first 4 and the last | 11 |
| Google Cloud | The first 2 and the last 2 | 12 |

AWS doesn't let you create a subnet smaller than a /28. Azure and Google Cloud go down to a /29, which leaves 3 and 4 addresses. Load balancers, containers and rolling updates need spare addresses too, and AWS can't change the size of a subnet later. A /24 is a comfortable start for a small service.

## Private ranges, and the ones that collide

You can use these at home, in an office or in a cloud network:

- `10.0.0.0/8`, from 10.0.0.0 to 10.255.255.255
- `172.16.0.0/12`, from 172.16.0.0 to 172.31.255.255
- `192.168.0.0/16`, from 192.168.0.0 to 192.168.255.255

172.32.0.1 is a public address, although it looks like it belongs to the second range.

If two networks use the same range, a VPN between them can't work properly. Think about who else is on the line before you choose:

- Many home routers use 192.168.0.0/24 or 192.168.1.0/24. An office network with the same range causes trouble for everybody who works from home.
- Docker gives its networks addresses from 172.17.0.0 up to 172.31.255.255 and then from 192.168.0.0/16. Google Cloud's documentation warns against 172.17.0.0/16 for this reason. You can change it with `default-address-pools` in Docker's `daemon.json`.
- 10.0.0.0/16 is in a great many tutorials, so it's often taken when two companies or teams connect their networks later. A less obvious block such as 10.83.0.0/16 costs nothing.

## Is an address in the range?

Python can tell you without extra packages:

```python
import ipaddress

office = ipaddress.ip_network("10.83.4.0/22")
print(ipaddress.ip_address("10.83.7.20") in office)            # True
print(office.overlaps(ipaddress.ip_network("10.83.6.0/24")))   # True
```

`ip_network("10.0.2.0/22")` stops with `10.0.2.0/22 has host bits set`. Add `strict=False` to get the network around that address.

For a quick look, the [Subnet Calculator](/subnet-calculator) shows the first and last address, the masks and the parts when you divide a network. The [Number Base Converter](/number-base-converter) shows a single number of the mask in binary, if you'd like to see the bits.

## References

- [RFC 4632: Classless Inter-domain Routing](https://www.rfc-editor.org/rfc/rfc4632)
- [RFC 1918: Address allocation for private internets](https://www.rfc-editor.org/rfc/rfc1918)
- [RFC 3021: Using 31-bit prefixes on point-to-point links](https://www.rfc-editor.org/rfc/rfc3021)
- [AWS: Subnet CIDR blocks](https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html)
- [Azure: Virtual Network FAQ](https://learn.microsoft.com/en-us/azure/virtual-network/virtual-networks-faq)
- [Google Cloud: Subnets](https://docs.cloud.google.com/vpc/docs/subnets)
- [Docker: Networking overview](https://docs.docker.com/engine/network/)
