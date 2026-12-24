---
headings:
  definition: What does the number after the slash mean?
  steps: How to work out a subnet
  examples: Three networks worked out
  options: Dividing a network
showExampleSizes: false
definition: |-
  It's the prefix length, or how many bits from the left are the same for every address in the network. In 10.20.0.0/16 the first 16 bits are fixed, which leaves 16 bits, or 65,536 addresses, for the devices inside.

  Enter any address with its prefix or its mask to see where the network starts and ends, how many hosts fit and which masks to put in a router or firewall.
steps:
  - Type an IPv4 or IPv6 address, a slash and the prefix length. An IPv4 mask such as 255.255.255.0 works too.
  - Read the network, the usable range and the masks. The results change as you type.
  - Choose a number under Divide into if you need several smaller networks of the same size.
  - Copy one row, or use Copy all to take the list of networks as well.
examples:
  - title: The network a server belongs to
    input: '172.16.40.9/21'
    note: 'The server address is inside the network. The /21 starts at 172.16.40.0 and runs to 172.16.47.255.'
  - title: A /22 divided into four office networks
    input: 'value=10.12.8.0/22 split=4'
    shown: 10.12.8.0/22, Divide into 4
    note: 'Two more bits are fixed, so each part is a /24.'
  - title: An IPv6 site
    input: '2001:db8:abcd:12::1/48'
    note: 'IPv6 has no broadcast address. The count of /64 networks tells you how many separate networks fit in the site.'
options:
  - name: Divide into
    description: 'Lists 2 to 256 networks of equal size inside the one you entered.'
errorReference:
  - code: SUBNET_EMPTY_INPUT
    description: 'No address was entered.'
  - code: SUBNET_INVALID_ADDRESS
    description: 'The text is not one IPv4 or IPv6 address. Numbers with a leading zero are refused.'
  - code: SUBNET_NO_MASK
    description: 'The address has no prefix or mask, so the size of the network is unknown.'
  - code: SUBNET_INVALID_MASK
    description: 'The prefix is too long, or the mask is not a row of ones followed by zeros.'
  - code: SUBNET_CANNOT_SPLIT
    description: 'The network has fewer addresses than the number of parts you chose.'
faq:
  - question: How many usable hosts does a /24 have?
    answer: '254. A /24 has 256 addresses, and the first (the network itself) and the last (broadcast) are not given to devices.'
  - question: Why does a /31 show two usable addresses?
    answer: 'A link between two routers does not need a broadcast address. RFC 3021 lets both ends of a /31 be used, which saves half the addresses of a /30.'
  - question: What is a wildcard mask?
    answer: 'It is the subnet mask with every bit reversed, so 255.255.255.0 becomes 0.0.0.255. Cisco access lists and OSPF settings expect it in this form.'
  - question: Why does my cloud provider offer fewer addresses than shown here?
    answer: 'Providers keep some for themselves. An AWS subnet, for example, reserves five addresses, so a /24 leaves 251. This page counts by the general rules of IP.'
relatedGuideIds: [cidr-subnet-sizes]
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
---

## Common IPv4 sizes

| Prefix | Subnet mask | Usable addresses |
| --- | --- | --- |
| /30 | 255.255.255.252 | 2 |
| /29 | 255.255.255.248 | 6 |
| /28 | 255.255.255.240 | 14 |
| /27 | 255.255.255.224 | 30 |
| /26 | 255.255.255.192 | 62 |
| /25 | 255.255.255.128 | 126 |
| /24 | 255.255.255.0 | 254 |
| /20 | 255.255.240.0 | 4,094 |
| /16 | 255.255.0.0 | 65,534 |

Each step up in the prefix halves the network, which is why you can divide one into 2, 4 or 8 equal parts but not into 3.

## Private, public or something else?

The **Type** row compares the network with the ranges that IANA has set aside. `192.168.0.0/16`, `10.0.0.0/8` and `172.16.0.0/12` are private and never reachable from the internet. `100.64.0.0/10` looks public but is used by providers behind their own NAT, so a router with such an address cannot take incoming connections. **Public** only means that no special range matches. It doesn't tell you whether the address is in use, or by whom.

## Subnet troubleshooting

**The network is not the address I typed.** You entered an address inside the network. A route or firewall rule normally wants the value in the **Network** row.

**`192.168.01.1/24` is refused.** Some programs read `01` as an octal number and others as 1. Write `192.168.1.1/24`.

**A mask such as `0.0.0.255` is refused.** That is a wildcard mask. The message gives the subnet mask that belongs to it.

**Two networks overlap.** Enter each one and compare the first and last addresses. Two CIDR networks are either separate or one lies completely inside the other, so there's no such thing as a partial overlap.

To see the bits of one part of an address, enter it in the [Number Base Converter](/number-base-converter).

## Limits and data handling<span id="limits-and-resource-protection"></span>

The page works out one network at a time and lists up to `256` parts. It doesn't contact the address or look up who owns it, and the address is not sent to our servers.
