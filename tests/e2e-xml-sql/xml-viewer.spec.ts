import AxeBuilder from '@axe-core/playwright';
import { buildXmlTree, getXmlKind, getXPath } from '../../src/engines/xml-viewer';
import { expect, test } from '../e2e/fixtures';

/** Default and prefixed namespaces, repeated names, mixed content and nodes outside the root. */
const DOCUMENT = `<?xml version="1.0"?><?go now?><!-- top -->
<feed xmlns="urn:atom" xmlns:m="urn:media" xml:lang="en">
  <title>One</title>
  <m:title>Two</m:title>
  <entry id="a" m:rank="1"><title>Three &amp; four</title></entry>
  <entry id="b">mixed <b>bold</b> text <b>again</b><!--x--><!--y--> end</entry>
  <plain xmlns=""><i/><i n="2">last</i><?p q?></plain>
</feed><!-- bottom -->`;

test('every XPath selects exactly its own node in the browser’s XPath engine', async ({ page }) => {
  await page.goto('/xml-viewer');
  const res = buildXmlTree(DOCUMENT);
  if (!res.ok) throw new Error('fixture must parse');
  const { tree } = res;
  const cases = Array.from({ length: tree.nodeCount }, (_, id) => ({
    kind: getXmlKind(tree, id),
    path: getXPath(tree, id),
    value: tree.values[id] ?? null,
  })).flatMap((c) => (c.path === null ? [] : [{ ...c, path: c.path }]));
  expect(cases.length).toBeGreaterThan(20);
  expect(new Set(cases.map((c) => c.path)).size).toBe(cases.length);

  const wrong = await page.evaluate(
    ([xml, list]) => {
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      const prefixes: Record<string, string> = {
        m: 'urn:media',
        xml: 'http://www.w3.org/XML/1998/namespace',
      };
      return list.flatMap((c) => {
        const found = doc.evaluate(c.path, doc, (p) => prefixes[p ?? ''] ?? null, 7, null);
        const text = found.snapshotItem(0)?.textContent ?? null;
        const ok = found.snapshotLength === 1 && (c.value === null || c.value === text);
        return ok ? [] : [`${c.path}: ${found.snapshotLength} nodes, "${text}"`];
      });
    },
    [DOCUMENT, cases] as const,
  );
  expect(wrong).toEqual([]);
});

test('xml-viewer: open, filter, copy, errors, keyboard, 320 px and axe', async ({
  page,
  context,
}, info) => {
  test.setTimeout(60_000);
  const canReadClipboard = info.project.name.startsWith('chromium');
  if (canReadClipboard) await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const copied = () => page.evaluate(() => navigator.clipboard.readText());

  await page.goto('/xml-viewer');
  await expect(page.locator('h1')).toHaveText('XML Viewer');
  const ws = page.locator('[data-workspace]');
  const rows = page.getByRole('treeitem');
  const upload = (text: string) =>
    page.locator('input[type=file]').setInputFiles({
      name: 'a.xml',
      mimeType: 'application/xml',
      buffer: Buffer.from(text),
    });
  const view = () => page.getByRole('button', { name: 'View XML Tree', exact: true }).click();

  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await view();
  await expect(ws).toHaveAttribute('data-status', 'success');
  // The root element is open and selected although the declaration comes first.
  await expect(rows.first()).toContainText('?xml');
  await expect(page.locator('[role="treeitem"][aria-selected="true"]')).toContainText('shipment');
  await expect(rows.filter({ hasText: 'parcel' })).toHaveCount(2);

  await page.getByRole('searchbox', { name: 'Filter XML tree' }).fill('bergen');
  await rows.filter({ hasText: 'Bergen' }).click();
  await expect(ws.locator('[data-node-inspector]')).toContainText('/shipment/parcel[2]/city');
  if (canReadClipboard) {
    await page.getByRole('button', { name: 'Copy XPath' }).click();
    await expect.poll(copied).toBe('/shipment/parcel[2]/city');
    await page.getByRole('button', { name: 'Copy value' }).click();
    await expect.poll(copied).toBe('Bergen');
    await page.getByRole('button', { name: 'Copy XML' }).click();
    await expect.poll(copied).toBe('<city>Bergen</city>');
  }
  await page.getByRole('searchbox', { name: 'Filter XML tree' }).fill('');

  // The declaration has no XPath, and an element with children has no single value.
  await rows.first().click();
  await expect(ws.locator('[data-node-inspector]')).toContainText('none for this kind of row');
  await expect(page.getByRole('button', { name: 'Copy XPath' })).toBeDisabled();
  await rows.first().press('ArrowDown');
  await expect(page.getByRole('button', { name: 'Copy value' })).toBeDisabled();
  await page.locator('[role="treeitem"][aria-selected="true"]').press('ArrowLeft');
  await expect(rows.filter({ hasText: 'parcel' })).toHaveCount(0);
  await page.locator('[role="treeitem"][aria-selected="true"]').press('ArrowRight');
  await expect(rows.filter({ hasText: 'parcel' })).toHaveCount(2);

  const axe = async () =>
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations.map((v) => v.id);
  expect(await axe()).toEqual([]);

  // A long path must wrap instead of widening the page.
  await upload(`${'<averylongelementname>'.repeat(30)}${'</averylongelementname>'.repeat(30)}`);
  await view();
  await page.getByRole('searchbox', { name: 'Filter XML tree' }).fill('averylong');
  await rows.last().click();
  const size = page.viewportSize();
  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
  if (size) await page.setViewportSize(size);

  // Files over the threshold go through the worker.
  await page.getByRole('button', { name: 'Reset session' }).click();
  await upload(`<list>${'<item>value</item>'.repeat(10_000)}</list>`);
  await view();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await expect(rows).toHaveCount(500);
  await page.getByRole('button', { name: 'Load 500 more' }).click();
  await expect(rows).toHaveCount(1000);

  await upload('<a>\n  <b></a>');
  await view();
  await expect(ws).toHaveAttribute('data-status', 'invalid');
  await expect(page.getByRole('alert')).toContainText('Error at line 2, column 6');
});
