import { getEntry } from 'astro:content';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Breadcrumb from '../../src/components/layout/Breadcrumb.astro';
import ToolDocumentation from '../../src/components/content/ToolDocumentation.astro';
import BrandLogo from '../../src/components/ui/BrandLogo.astro';
import Icon from '../../src/components/ui/Icon.astro';
import IconButton from '../../src/components/ui/IconButton.astro';
import Button from '../../src/components/ui/Button.astro';
import TextInput from '../../src/components/ui/TextInput.astro';
import Checkbox from '../../src/components/ui/Checkbox.astro';
import Badge from '../../src/components/ui/Badge.astro';
import StatusMessage from '../../src/components/ui/StatusMessage.astro';
import Card from '../../src/components/ui/Card.astro';
import { icons } from '../../src/icons/material-symbols';
import minifier from '../../src/registry/tools/json-minifier';
import { engine as format } from '../../src/engines/json-format';
import { engine as minify } from '../../src/engines/json-minify';
import { toolSeo } from '../../src/seo/meta';
import { draft, tool as makeTool } from '../registry/fixtures';

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});
const render = (c: Parameters<AstroContainer['renderToString']>[0], props = {}, slot?: string) =>
  container.renderToString(c, { props, ...(slot ? { slots: { default: slot } } : {}) });

describe('accessibility contracts of shared primitives', () => {
  it('Icon is decorative by default and named when labelled', async () => {
    const decorative = await render(Icon, { name: 'search' });
    expect(decorative).toContain('aria-hidden="true"');
    expect(decorative).not.toContain('role="img"');
    const labelled = await render(Icon, { name: 'lock', label: 'Processed locally' });
    expect(labelled).toContain('role="img"');
    expect(labelled).toContain('aria-label="Processed locally"');
  });

  it('IconButton exposes its label as the accessible name and defaults to type=button', async () => {
    const html = await render(IconButton, { icon: 'dark_mode', label: 'Toggle theme' });
    expect(html).toMatch(/<button[^>]*type="button"/);
    expect(html).toContain('aria-label="Toggle theme"');
    expect(html).toContain('aria-hidden="true"'); // inner icon hidden
  });

  it('Button renders <a> with href and <button type=button> otherwise', async () => {
    expect(await render(Button, { href: '/tools' }, 'All tools')).toMatch(/<a[^>]*href="\/tools"/);
    expect(await render(Button, { variant: 'primary' }, 'Minify JSON')).toMatch(
      /<button[^>]*type="button"/,
    );
  });

  it('TextInput associates label, hint and error; error sets aria-invalid', async () => {
    const html = await render(TextInput, {
      id: 'indent',
      label: 'Indent',
      hint: 'Spaces',
      error: 'Too big',
    });
    expect(html).toMatch(/<label[^>]*for="indent"/);
    expect(html).toContain('aria-describedby="indent-hint indent-error"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('id="indent-error"');
  });

  it('TextInput keeps a programmatic label when visually hidden', async () => {
    const html = await render(TextInput, {
      id: 'q',
      label: 'Search tools',
      hideLabel: true,
      search: true,
    });
    expect(html).toMatch(/<label[^>]*for="q"[^>]*class="[^"]*sr-only/);
    expect(html).toContain('type="search"');
  });

  it('Checkbox is a native checkbox wrapped in its label', async () => {
    const html = await render(Checkbox, {
      id: 'auto',
      label: 'Update as you type',
      checked: true,
    });
    expect(html).toMatch(/<label[^>]*for="auto"[\s\S]*<input[^>]*type="checkbox"/);
  });

  it('status Badges always include an icon and the text (not colour alone)', async () => {
    for (const tone of ['success', 'warning', 'error'] as const) {
      const html = await render(Badge, { tone }, 'Label');
      expect(html).toContain('<svg');
      expect(html).toContain('Label');
    }
  });

  it('StatusMessage uses alert for live errors, status for other live messages, none when static', async () => {
    expect(await render(StatusMessage, { tone: 'error', title: 'Bad', live: true })).toContain(
      'role="alert"',
    );
    expect(await render(StatusMessage, { tone: 'success', title: 'Ok', live: true })).toContain(
      'role="status"',
    );
    expect(await render(StatusMessage, { tone: 'info', title: 'Note' })).not.toContain('role=');
  });

  it('linked Card renders one <a> around its content', async () => {
    const html = await render(Card, { href: '/json-minifier' }, '<h3>JSON Minifier</h3>');
    expect(html.match(/<a /g)).toHaveLength(1);
  });

  it('BrandLogo lockup hides the symbol and names the lettering in text; symbol variant is named', async () => {
    const lockup = await render(BrandLogo);
    expect(lockup).toContain('aria-hidden="true"');
    expect(lockup).toContain('Code Data Tools</span>');
    expect(lockup.match(/class="cdt-logo-tile"/g)).toHaveLength(7);
    expect(lockup.match(/class="cdt-logo-center"/g)).toHaveLength(1);
    const symbol = await render(BrandLogo, { variant: 'symbol' });
    expect(symbol).toContain('role="img"');
    expect(symbol).toContain('aria-label="Code Data Tools"');
  });

  it('components emit no inline style attributes or scripts (CSP style-src/script-src self)', async () => {
    const all = [
      await render(BrandLogo),
      await render(Button, { variant: 'primary', icon: 'compress' }, 'x'),
      await render(TextInput, { id: 'a', label: 'A', search: true }),
      await render(Badge, { tone: 'warning' }, 'x'),
    ].join('');
    expect(all).not.toMatch(/\sstyle=|<script|<style/);
  });
});

describe('vendored icons', () => {
  it('every icon is a single valid SVG path', () => {
    for (const [name, d] of Object.entries(icons)) {
      // Paths may start with absolute (M) or relative (m) moveto; only path-command characters.
      expect(d, name).toMatch(/^[Mm][-\d.\s,A-Za-z]+$/);
    }
  });
});

describe('ToolDocumentation', () => {
  it('hides related section when targets are drafts and renders published tools & guides automatically', async () => {
    const entry = await getEntry('tools', 'json-minifier');
    expect(entry).toBeDefined();
    if (!entry) return;
    const exampleOutput = (input: string) => ({ text: minify(input).output ?? '' });

    const draftOnly = await render(ToolDocumentation, {
      tool: minifier,
      entry,
      exampleOutput,
      related: [draft('json-formatter')],
      guidesOverride: [],
    });
    expect(draftOnly).not.toContain('Related tools</h2>');
    expect(draftOnly).not.toContain('aria-label="Guides"');
    expect(draftOnly).toContain('whitespace-pre-wrap');
    expect(draftOnly).toContain('[overflow-wrap:anywhere]');

    const withPublished = await render(ToolDocumentation, {
      tool: minifier,
      entry,
      exampleOutput,
      related: [
        makeTool('json-formatter', { name: 'JSON Formatter', shortDescription: 'Format JSON.' }),
        draft('json-diff'),
      ],
      guidesOverride: [
        {
          slug: 'json-minification',
          title: 'How JSON minification preserves data',
          description: 'Guide desc.',
        },
      ],
    });
    expect(withPublished).toContain('Related tools</h2>');
    expect(withPublished).toContain('href="/json-formatter"');
    expect(withPublished).toContain('href="/guides/json-minification"');
    expect(withPublished).not.toContain('href="/json-diff"');

    const order = [
      'Smaller JSON with every digit intact',
      'How to minify JSON',
      'JSON minification examples',
      'When a one-line JSON file helps',
      'All messages and what they mean',
      'Frequently asked questions',
      'References</h2>',
      'Related tools</h2>',
      'aria-label="Guides"',
    ].map((heading) => withPublished.indexOf(heading));
    expect(order.every((pos, i) => pos >= 0 && (i === 0 || pos > (order[i - 1] ?? -1)))).toBe(true);
  });

  it('published json-formatter fixture renders category breadcrumb and reciprocal published links while hiding drafts', async () => {
    const category = {
      id: 'json-tools' as const,
      name: 'JSON Tools',
      icon: 'data_object' as const,
      shortDescription: 'JSON utilities.',
      intro: 'JSON intro.',
    };
    const publishedFormatter = makeTool('json-formatter', {
      name: 'JSON Formatter',
      shortDescription:
        'Format, beautify and validate JSON without changing its values or key order.',
      relatedToolIds: ['json-minifier', 'json-validator', 'json-viewer'],
    });
    const seo = toolSeo({
      tool: publishedFormatter,
      category,
      ready: true,
      env: 'production',
    });
    const breadcrumbHtml = await render(Breadcrumb, { items: seo.breadcrumb });
    expect(breadcrumbHtml).toContain('href="/"');
    expect(breadcrumbHtml).toContain('Home');
    expect(breadcrumbHtml).toContain('href="/json-tools"');
    expect(breadcrumbHtml).toContain('JSON Tools');
    expect(breadcrumbHtml).toContain('aria-current="page"');
    expect(breadcrumbHtml).toContain('JSON Formatter');

    const entry = await getEntry('tools', 'json-formatter');
    expect(entry).toBeDefined();
    if (!entry) return;
    const html = await render(ToolDocumentation, {
      tool: publishedFormatter,
      entry,
      exampleOutput: (input: string) => ({ text: format(input, { indent: '2' }).output ?? '' }),
      related: [minifier, draft('json-validator'), draft('json-viewer')],
      guidesOverride: [
        {
          slug: 'json-minification',
          title: 'How JSON minification preserves data',
          description: 'Guide desc.',
        },
      ],
    });
    expect(html).toContain('Related tools</h2>');
    expect(html).toContain('href="/json-minifier"');
    expect(html).toContain('href="/guides/json-minification"');
    expect(html).not.toContain('href="/json-validator"');
    expect(html).not.toContain('href="/json-viewer"');
  });
});
