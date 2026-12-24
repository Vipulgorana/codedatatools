import { generateLorem, LOREM_MAX } from '../../engines/lorem-ipsum';
import { GenerateWorkspace, type GenerateWorkspaceConfig } from './GenerateWorkspace';

export function LoremIpsumGenerator({ name }: { name: string; sample: string; slug: string }) {
  const config: GenerateWorkspaceConfig = {
    toolName: name,
    rememberAs: 'lorem-ipsum-generator',
    processLabel: 'New Text',
    processIcon: 'notes',
    outputLabel: 'Placeholder text',
    downloadName: 'lorem-ipsum.txt',
    separator: '\n\n',
    prose: true,
    options: [
      {
        type: 'select',
        id: 'unit',
        label: 'Count by',
        default: 'paragraphs',
        choices: [
          { value: 'paragraphs', label: 'Paragraphs' },
          { value: 'sentences', label: 'Sentences' },
          { value: 'words', label: 'Words' },
        ],
      },
      { type: 'number', id: 'count', label: 'Amount', default: 3, min: 1, max: LOREM_MAX.words },
      {
        type: 'checkbox',
        id: 'start',
        label: 'Start with “Lorem ipsum”',
        hint: 'Begins with the familiar words “Lorem ipsum dolor sit amet”.',
        default: true,
      },
      {
        type: 'checkbox',
        id: 'html',
        label: 'HTML tags',
        hint: 'Puts <p> and </p> around each paragraph or sentence.',
        default: false,
      },
    ],
    generate: (vals) => {
      const res = generateLorem({
        unit: String(vals['unit']),
        count: Number(vals['count']),
        startWithLorem: Boolean(vals['start']),
        html: Boolean(vals['html']),
      });
      if (!res.ok) return { ok: false, message: res.message };
      return {
        ok: true,
        items: res.items,
        metrics: [
          { label: 'Words', value: res.words.toLocaleString('en-US') },
          { label: 'Characters', value: res.characters.toLocaleString('en-US') },
        ],
      };
    },
  };

  return <GenerateWorkspace config={config} />;
}
