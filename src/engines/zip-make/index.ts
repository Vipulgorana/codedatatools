/** Packs chosen files into one ZIP file, compressing with the browser's own DEFLATE. */
import type { Engine } from '../../workspace/contracts';
import { uniqueNames } from '../image-output';
import { answer, problem, readSettings } from '../settings-shared';
import { buildZip, type ZipEntry } from '../zip-store';

export const ZIP_MAKE_CODES = ['ZIP_NO_FILES', 'ZIP_TOO_LARGE'] as const;

export const MAX_ZIP_FILES = 500;
export const MAX_ZIP_INPUT = 200_000_000;

export const tooLarge = () =>
  `Together the files are larger than ${MAX_ZIP_INPUT / 1e6} MB. Leave some out.`;

/** A name that every system accepts, ending in `.zip`. */
export function zipName(typed: string): string {
  const name = typed
    .trim()
    .replace(/\.zip$/i, '')
    .replace(/[\p{Cc}<>:"/\\|?*]+/gu, '-')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 100);
  return `${name || 'files'}.zip`;
}

async function deflate(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Files with the same name get a number, so that none replaces another on unpacking. */
export async function packZip(
  files: readonly { name: string; file: Blob }[],
  modified: Date,
): Promise<Blob> {
  const names = uniqueNames(files.map((f) => f.name));
  const entries: ZipEntry[] = [];
  for (const [i, { file }] of files.entries()) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    entries.push({ name: names[i] as string, bytes, packed: await deflate(bytes) });
  }
  return new Blob(buildZip(entries, modified) as Uint8Array<ArrayBuffer>[], {
    type: 'application/zip',
  });
}

/** `name=photos`, `files=a.jpg, a.jpg`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const files = (o['files'] ?? '')
    .split(',')
    .map((f) => f.trim())
    .filter(Boolean);
  if (!files.length) return problem('ZIP_NO_FILES', 'Choose at least one file.');
  if (Number(o['megabytes'] ?? 0) * 1e6 > MAX_ZIP_INPUT)
    return problem('ZIP_TOO_LARGE', tooLarge());
  return answer(zipName(o['name'] ?? ''), ...uniqueNames(files).map((f) => `  ${f}`));
};
