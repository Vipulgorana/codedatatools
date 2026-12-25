import {
  PDFArray,
  PDFDict,
  PDFHexString,
  PDFName,
  PDFStream,
  PDFString,
  type PDFDocument,
  type PDFObject,
} from '@cantoo/pdf-lib';
import type { ProtectOptions } from './index';

const random = () =>
  [...crypto.getRandomValues(new Uint8Array(24))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

function holdsText(object: PDFObject): boolean {
  if (object instanceof PDFString || object instanceof PDFHexString) return true;
  if (object instanceof PDFArray) return object.asArray().some(holdsText);
  return object instanceof PDFDict && object.values().some(holdsText);
}

/**
 * Whoever knows the owner password may do everything. It is random and thrown away, because a second
 * password that nobody noted would only look like a safeguard.
 */
export function protect(document: PDFDocument, options: ProtectOptions): void {
  const { context, catalog } = document;
  // pdf-lib leaves text in the description of a stream unencrypted, and readers then "decrypt" it
  // into noise, for example a color palette. As objects of their own these texts are encrypted.
  for (const [, object] of context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFStream)) continue;
    for (const [key, value] of object.dict.entries())
      if (holdsText(value)) object.dict.set(key, context.register(value));
  }
  // PDF/A, a format for archives, forbids encryption. The new file must not claim to be one.
  const metadata = catalog.lookup(PDFName.of('Metadata'));
  if (metadata instanceof PDFStream) catalog.delete(PDFName.of('Metadata'));
  document.encrypt({
    userPassword: options.password,
    ownerPassword: random(),
    algorithm: options.cipher,
    permissions: {
      ...(options.allowPrinting ? { printing: 'highResolution' as const } : {}),
      copying: options.allowCopying,
      contentAccessibility: true,
      modifying: options.allowChanges,
      annotating: options.allowChanges,
      fillingForms: options.allowChanges,
      documentAssembly: options.allowChanges,
    },
  });
}
