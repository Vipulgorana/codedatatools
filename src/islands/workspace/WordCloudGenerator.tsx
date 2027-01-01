import { useState } from 'react';
import { buttonClass } from '../../components/ui/variants';
import { engine, type CloudResult } from '../../engines/word-cloud';
import definition from '../../registry/tools/word-cloud-generator';
import { lookOptions } from './ChartWorkspace';
import { FigureActions, FigureCanvas, groundOf } from './FigureView';
import { ToolbarButton } from './parts';
import { ToolWorkspace, type ViewSettings, type WorkspaceConfig } from './ToolWorkspace';

const ROWS = 50;

function CloudView({ data, settings }: { data: CloudResult; settings: ViewSettings }) {
  const removed = (settings.values.removed as readonly string[] | undefined) ?? [];
  const rows = data.words.slice(0, ROWS);
  return (
    <div className="flex flex-col gap-md lg:h-full">
      <div
        className="overflow-hidden rounded-sm border border-border bg-image-checker lg:min-h-0 lg:flex-1 lg:shrink-0 lg:basis-[calc(100%-3.75rem)]"
        style={{ background: groundOf(data) }} // CSSOM: allowed by CSP
      >
        <FigureCanvas
          figure={data}
          fluid
          fills
          label={`Word cloud of ${data.shown} words. The list below has the words and their counts.`}
        />
      </div>
      <div className="flex flex-col gap-sm" data-cloud-words>
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <h3 className="text-label-lg">
            {data.different.toLocaleString('en-US')} different words
            {data.different > ROWS && `, the first ${ROWS}`}
          </h3>
          {removed.length > 0 && (
            <button
              type="button"
              className={buttonClass('ghost', 'sm')}
              onClick={() => settings.change({ removed: [] })}
            >
              Put back {removed.length} removed
            </button>
          )}
        </div>
        <ul className="flex flex-wrap gap-xs">
          {rows.map(({ text, count }) => (
            <li key={text} className="max-w-full">
              <button
                type="button"
                className="inline-flex min-h-control max-w-full cursor-pointer items-center gap-xs rounded-base border border-border bg-surface px-sm text-body-sm hover:bg-surface-secondary"
                title={`Leave out ${text}`}
                onClick={() => settings.change({ removed: [...removed, text] })}
              >
                <span className="sr-only">Leave out </span>
                <span className="truncate">{text}</span>
                <span className="text-on-surface-secondary tabular-nums">
                  {count.toLocaleString('en-US')}
                </span>
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function WordCloudGenerator({ name, sample }: { name: string; sample: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: definition.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:word-cloud-generator',
    inputLabel: 'Text',
    outputLabel: 'Word cloud',
    language: 'plain',
    wrapInput: true,
    split: 36,
    tall: true,
    outputView: {
      label: 'Cloud',
      textLabel: 'Words',
      regionLabel: 'Word cloud and words',
      ownExport: true,
      toolbar: (data, settings) => (
        <>
          <ToolbarButton
            icon="shuffle"
            variant="secondary"
            onClick={() => settings.change({ seed: Number(settings.values.seed ?? 0) + 1 })}
          >
            Shuffle
          </ToolbarButton>
          <FigureActions figure={data as CloudResult} ready={!settings.stale} />
        </>
      ),
      render: (data, _, settings) => <CloudView data={data as CloudResult} settings={settings} />,
    },
    processLabel: 'Make word cloud',
    processIcon: 'cloud',
    validLabel: 'Word cloud made',
    invalidLabel: 'Not made',
    downloadName: 'words.tsv',
    downloadMime: 'text/tab-separated-values;charset=utf-8',
    accept: '.txt,.md,.csv,text/plain',
    inputPlaceholder: 'Paste a text, or one word and its number on each line',
    outputPlaceholder: 'The word cloud will appear here.',
    options: [
      {
        type: 'select',
        id: 'most',
        tab: 'Words',
        label: 'Words at most',
        default: '100',
        choices: ['25', '50', '100', '150', '250'].map((value) => ({ value, label: value })),
      },
      {
        type: 'select',
        id: 'palette',
        tab: 'Style',
        label: 'Colors',
        default: 'mixed',
        choices: [
          { value: 'mixed', label: 'Mixed' },
          { value: 'blue', label: 'Shades of blue' },
          { value: 'ink', label: 'One color' },
        ],
      },
      {
        type: 'select',
        id: 'direction',
        tab: 'Style',
        label: 'Turned words',
        default: 'some',
        choices: [
          { value: 'flat', label: 'None' },
          { value: 'some', label: 'Some' },
          { value: 'half', label: 'Half' },
        ],
      },
      ...lookOptions(),
      {
        type: 'text',
        id: 'title',
        tab: 'Style',
        label: 'Title',
        default: '',
        placeholder: 'No title',
      },
      {
        type: 'text',
        id: 'leaveOut',
        tab: 'Words',
        label: 'Leave out',
        hint: 'Words separated by commas or spaces.',
        default: '',
      },
      {
        type: 'checkbox',
        id: 'skipCommon',
        tab: 'Words',
        label: 'Skip common words',
        hint: 'Such as "the" and "and", in English, German, Spanish and French.',
        default: true,
      },
      { type: 'checkbox', id: 'numbers', tab: 'Words', label: 'Count numbers', default: false },
    ],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/word-cloud/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
