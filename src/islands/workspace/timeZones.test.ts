import { expect, it } from 'vitest';
import { buildZones, findZones, zoneChoices } from './timeZones';

const find = (query: string) => findZones(zoneChoices(), query).map((z) => z.value);

it('lists the browser zone, UTC and every zone once, under current names', () => {
  const values = zoneChoices().map((z) => z.value);
  expect(values.slice(0, 2)).toEqual(['local', 'UTC']);
  expect(values.length).toBeGreaterThan(300);
  expect(new Set(values).size).toBe(values.length);
  expect(values).toContain('Asia/Kolkata');
  expect(values).not.toContain('Asia/Calcutta');
});

it('finds a zone by city, by region and by an older name', () => {
  expect(find('new york')).toEqual(['America/New_York']);
  expect(find('New_York america')).toEqual(['America/New_York']);
  expect(find('calcutta')).toContain('Asia/Kolkata');
  expect(find('gmt')).toEqual(['UTC']);
  expect(find('nowhere')).toEqual([]);
});

it('finds a zone by both names, whichever one the browser lists', () => {
  for (const listed of [['Asia/Calcutta'], ['Asia/Kolkata'], ['Asia/Calcutta', 'Asia/Kolkata']]) {
    const zones = buildZones(listed);
    for (const query of ['calcutta', 'kolkata'])
      expect(findZones(zones.slice(2), query).map((z) => z.value)).toEqual(['Asia/Kolkata']);
  }
  expect(buildZones(['Europe/Paris']).slice(2)).toHaveLength(1);
});
