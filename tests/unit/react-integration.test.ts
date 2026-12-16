import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getContainerRenderer } from '@astrojs/react';
import { describe, expect, it } from 'vitest';
import ReactProbeHost from '../../src/components/dev/ReactProbeHost.astro';

describe('React integration (ADR-004)', () => {
  it('renders a React component through the Astro React renderer', async () => {
    const renderers = await loadRenderers([getContainerRenderer()]);
    const container = await AstroContainer.create({ renderers });
    const html = await container.renderToString(ReactProbeHost);
    expect(html).toContain('data-react-probe');
    expect(html).toContain('React island clicks: <!-- -->0');
  });
});
