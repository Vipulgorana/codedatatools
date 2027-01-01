/** What a JSON tool can offer beside an error: a repair, or the tool for what was pasted (ADR-128). */
import { useEffect, useState } from 'react';
import { detectText } from '../../lib/detect';

interface Offer {
  slug: string;
  label: string;
}
export interface ErrorHelp {
  /** Replaces the title and the message: the text is not JSON at all. */
  title?: string;
  message?: string;
  actions: readonly Offer[];
}

const OTHER_FORMATS: Readonly<Record<string, { name: string; actions: readonly Offer[] }>> = {
  csv: {
    name: 'CSV',
    actions: [
      { slug: 'csv-to-json', label: 'Turn it into JSON' },
      { slug: 'csv-viewer', label: 'View as a table' },
    ],
  },
  xml: {
    name: 'XML',
    actions: [
      { slug: 'xml-to-json', label: 'Turn it into JSON' },
      { slug: 'xml-viewer', label: 'View as a tree' },
    ],
  },
  yaml: {
    name: 'YAML',
    actions: [
      { slug: 'yaml-to-json', label: 'Turn it into JSON' },
      { slug: 'yaml-formatter', label: 'Format as YAML' },
    ],
  },
};

/** A repair is tried on every error, so very large texts are left alone. */
const REPAIR_MAX_CHARS = 1_000_000;

/** Null until there is something to offer. "Repair it" appears only when the repair works. */
export async function helpFor(text: string, toolId: string): Promise<ErrorHelp | null> {
  const other = OTHER_FORMATS[detectText(text) ?? ''];
  if (other)
    return {
      title: `This looks like ${other.name}, not JSON`,
      message: 'Your text is still in the box. Take it to a tool that fits:',
      actions: other.actions.filter((a) => a.slug !== toolId),
    };
  if (toolId === 'json-repair' || text.length > REPAIR_MAX_CHARS) return null;
  const { repairJsonDetailed } = await import('../../engines/json-repair');
  const repaired = repairJsonDetailed(text);
  return repaired.ok && repaired.totalChanges > 0
    ? { actions: [{ slug: 'json-repair', label: 'Repair it' }] }
    : null;
}

/** `errors` stands for one failed run; it is null while there is none in a JSON text. */
export function useErrorHelp(
  errors: readonly unknown[] | null,
  getText: () => string,
  toolId: string,
): ErrorHelp | null {
  const [found, setFound] = useState<{ errors: readonly unknown[]; help: ErrorHelp | null }>();
  const [reader] = useState(() => getText);
  useEffect(() => {
    if (errors === null) return;
    let isWanted = true;
    helpFor(reader(), toolId).then(
      (help) => {
        if (isWanted) setFound({ errors, help });
      },
      () => undefined, // without the repair code the message stays as it is
    );
    return () => {
      isWanted = false;
    };
  }, [errors, reader, toolId]);
  return errors !== null && found?.errors === errors ? found.help : null;
}
