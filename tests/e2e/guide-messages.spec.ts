import { expect, test } from './fixtures';

/** The guide on XML errors quotes Chrome's own messages, so a new Chrome can make it wrong. */
test('Chrome reports XML errors in the words of the guide', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'The guide quotes Chrome');
  await page.goto('/guides/fix-xml-errors');
  const table = await page.locator('main table').first().innerText();
  const cases = {
    '<c>Tom & Jerry</c>': 'xmlParseEntityRef: no name',
    '<c u="?a=1&b=2"/>': "EntityRef: expecting ';'",
    '<a>1 < 2</a>': 'StartTag: invalid element name',
    '<o><i>Tea</o></i>': 'Opening and ending tag mismatch',
    '<a><b></b>': 'Premature end of data in tag',
    '<p>&nbsp;</p>': "Entity 'nbsp' not defined",
    '\n<?xml version="1.0"?><a/>': 'XML declaration allowed only at the start of the document',
    'Error\n<a/>': "Start tag expected, '<' not found",
    '<i/><i/>': 'Extra content at the end of the document',
    '<x:a/>': 'Namespace prefix x on a is not defined',
  };
  for (const [xml, message] of Object.entries(cases)) {
    const shown = await page.evaluate(
      (text) =>
        new DOMParser().parseFromString(text, 'application/xml').documentElement.textContent,
      xml,
    );
    expect(shown).toContain(message);
    expect(table).toContain(message);
  }
});
