/** The only ways between a workspace and the clipboard or the disk, so that each result taken is noticed. */
import { resultTaken, setInputSource } from './tool-use';

export function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  resultTaken();
}

/** Rejects like the browser's own function when copying is blocked. */
export async function copyToClipboard(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
  resultTaken();
}

/** Safari wants the promise, not the finished picture, or it forgets that a button was pressed. */
export async function copyPicture(png: Blob | Promise<Blob>): Promise<void> {
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
  resultTaken();
}

/** For the Paste buttons. What comes out of the clipboard is the visitor's own input. */
export async function readClipboard(): Promise<string> {
  const text = await navigator.clipboard.readText();
  if (text) setInputSource('own');
  return text;
}
