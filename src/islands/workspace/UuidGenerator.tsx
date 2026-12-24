import { generateUuidBatch, type UuidVersion } from '../../engines/uuid-generate';
import { UuidReader } from './UuidReader';
import { GenerateWorkspace, type GenerateWorkspaceConfig } from './GenerateWorkspace';

export function UuidGenerator({ name }: { name: string; sample: string; slug: string }) {
  const config: GenerateWorkspaceConfig = {
    toolName: name,
    rememberAs: 'uuid-generator',
    processLabel: 'Regenerate UUIDs',
    processIcon: 'fingerprint',
    outputLabel: 'Generated UUIDs',
    downloadName: 'uuids.txt',
    securityNote:
      'Generated locally via Web Crypto (v4 via crypto.randomUUID, v7 per RFC 9562 monotonic batch). Nothing is stored or transmitted.',
    options: [
      {
        type: 'select',
        id: 'version',
        label: 'UUID version',
        default: 'v4',
        choices: [
          { value: 'v4', label: 'v4 (random)' },
          { value: 'v7', label: 'v7 (sorts by time)' },
        ],
      },
      {
        type: 'number',
        id: 'count',
        label: 'Count',
        default: 5,
        min: 1,
        max: 1000,
      },
      {
        type: 'checkbox',
        id: 'uppercase',
        label: 'Uppercase hex',
        default: false,
      },
      {
        type: 'checkbox',
        id: 'hyphens',
        label: 'Include hyphens',
        default: true,
      },
    ],
    generate: (vals) => {
      const version = (vals['version'] === 'v7' ? 'v7' : 'v4') as UuidVersion;
      const count = Number(vals['count'] ?? 5);
      const res = generateUuidBatch({
        version,
        count,
        uppercase: Boolean(vals['uppercase']),
        hyphens: Boolean(vals['hyphens']),
      });
      if (!res.ok) return { ok: false, message: res.message };
      return {
        ok: true,
        items: res.items,
        metrics: [{ label: 'Version', value: version.toUpperCase() }],
      };
    },
  };

  return (
    <div className="flex flex-col gap-lg">
      <GenerateWorkspace config={config} />
      <UuidReader />
    </div>
  );
}
