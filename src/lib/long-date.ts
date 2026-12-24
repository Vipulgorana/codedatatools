/** "2026-12-24" as "December 24, 2026". The time zone is fixed, so a build machine cannot shift the day. */
export const longDate = (iso: string): string =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
