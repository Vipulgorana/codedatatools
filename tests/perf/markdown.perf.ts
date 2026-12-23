import { performance } from 'node:perf_hooks';
import { expect, it } from 'vitest';
import { engine, type MarkdownData } from '../../src/engines/markdown-render';

const SECTION = `## Section with *emphasis*

A paragraph with **bold**, \`code\`, a [link](https://example.com/page "title") and more words.

- item one
- [ ] item two

| a | b |
| --- | --- |
| 1 | 2 |

\`\`\`js
const x = 1;
\`\`\`

`;

it('measures Markdown Viewer at its limits (median of 5)', () => {
  const results = [32, 256, 2048].map((kib) => {
    const input = SECTION.repeat(Math.floor((kib * 1024) / SECTION.length));
    let nodes = 0;
    const times = Array.from({ length: 5 }, () => {
      const start = performance.now();
      const result = engine(input, undefined, { progress: () => undefined });
      const time = performance.now() - start;
      expect(result.ok).toBe(true);
      ({ nodes } = result.data as MarkdownData);
      return time;
    }).sort((a, b) => a - b);
    return `${kib} KiB: ${(times[2] ?? 0).toFixed(1)} ms, ${nodes} elements`;
  });
  console.log(results.join('\n'));
}, 60_000);
