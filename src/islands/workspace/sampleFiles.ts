/** Sample files made from the CC0 sample photos, for tools that do not start with a picture or a PDF. */
const FILES = {
  webm: ['harbour.webm', 'video/webm'],
  mp4: ['harbour.mp4', 'video/mp4'],
  sound: ['melody.mp3', 'audio/mpeg'],
  gif: ['coffee.gif', 'image/gif'],
  heic: ['coffee.heic', 'image/heic'],
  qr: ['qr-code.png', 'image/png'],
} as const;

/** Gives the sample to `open`, like a chosen file. */
export async function openSample(
  kind: 'video' | Exclude<keyof typeof FILES, 'webm' | 'mp4'>,
  open: (files: File[]) => void,
  onProblem: (message: string) => void,
): Promise<void> {
  const isMp4 = kind === 'video' && document.createElement('video').canPlayType('video/mp4') !== '';
  const [name, type] = FILES[kind === 'video' ? (isMp4 ? 'mp4' : 'webm') : kind];
  try {
    const response = await fetch(`/examples/files/${name}`);
    if (!response.ok) throw new Error(name);
    open([new File([await response.blob()], name, { type })]);
  } catch {
    onProblem('The sample could not be loaded. Check your connection and try again.');
  }
}
