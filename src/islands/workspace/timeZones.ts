/** All time zones that the browser knows, for the searchable field. */
export interface ZoneChoice {
  /** IANA name, or `local` for the zone of the browser. */
  value: string;
  label: string;
  /** Other words to find it by. */
  search: string;
}

/** Browsers still list some zones under a name that IANA has replaced. */
const RENAMED: Record<string, string> = {
  'Africa/Asmera': 'Africa/Asmara',
  'America/Buenos_Aires': 'America/Argentina/Buenos_Aires',
  'America/Godthab': 'America/Nuuk',
  'America/Indianapolis': 'America/Indiana/Indianapolis',
  'America/Louisville': 'America/Kentucky/Louisville',
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Atlantic/Faeroe': 'Atlantic/Faroe',
  'Europe/Kiev': 'Europe/Kyiv',
  'Pacific/Enderbury': 'Pacific/Kanton',
  'Pacific/Ponape': 'Pacific/Pohnpei',
  'Pacific/Truk': 'Pacific/Chuuk',
};

function isKnown(name: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

/** `America/New_York` as people type it. */
const words = (name: string) => name.replaceAll('_', ' ').replaceAll('/', ' ');

export function localZone(): string {
  const name = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const current = RENAMED[name];
  return current && isKnown(current) ? current : name;
}

/** `listed` differs: Chrome gives Asia/Calcutta, Firefox and Safari give Asia/Kolkata. */
export function buildZones(listed: readonly string[]): ZoneChoice[] {
  const zones = new Map(listed.map((name) => [name, words(name)]));
  for (const [old, current] of Object.entries(RENAMED)) {
    if (!isKnown(current) || !(zones.has(old) || zones.has(current))) continue;
    zones.delete(old);
    zones.set(current, `${words(current)} ${words(old)}`); // both names find it
  }
  zones.delete('UTC');
  const local = localZone();
  return [
    {
      value: 'local',
      label: `Browser time zone (${local})`,
      search: `local browser ${words(local)}`,
    },
    { value: 'UTC', label: 'UTC', search: 'utc gmt' },
    ...[...zones]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([value, search]) => ({ value, label: value, search })),
  ];
}

let cached: ZoneChoice[] | undefined;
export function zoneChoices(): ZoneChoice[] {
  cached ??= buildZones(Intl.supportedValuesOf('timeZone'));
  return cached;
}

/** Every typed word has to appear; `_` and `/` count as spaces. */
export function findZones(choices: readonly ZoneChoice[], query: string): ZoneChoice[] {
  const parts = words(query).toLowerCase().split(/\s+/).filter(Boolean);
  return choices.filter(({ label, search }) => {
    const text = `${words(label)} ${search}`.toLowerCase();
    return parts.every((part) => text.includes(part));
  });
}
