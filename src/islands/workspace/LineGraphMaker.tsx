import definition from '../../registry/tools/line-graph-maker';
import { engine } from '../../engines/line-chart';
import type { OptionSpec } from './ToolWorkspace';
import { axisTexts, chartTexts, ChartWorkspace, lookOptions, readOptions } from './ChartWorkspace';

const OPTIONS: readonly OptionSpec[] = [
  {
    type: 'select',
    id: 'type',
    label: 'Fill',
    default: 'line',
    choices: [
      { value: 'line', label: 'Lines only' },
      { value: 'area', label: 'Area below' },
    ],
  },
  ...chartTexts,
  ...axisTexts,
  ...lookOptions(),
  ...readOptions,
  { type: 'checkbox', id: 'zero', label: 'Start at zero', default: false },
  {
    type: 'checkbox',
    id: 'log',
    label: 'Logarithmic scale',
    hint: 'Equal steps multiply. Good for growth from small to very large.',
    default: false,
  },
  { type: 'checkbox', id: 'markers', label: 'Mark the points', default: true },
  { type: 'checkbox', id: 'joinGaps', label: 'Join gaps', default: false },
  { type: 'checkbox', id: 'showValues', label: 'Show values', default: false },
];

export function LineGraphMaker({ name, sample }: { name: string; sample: string }) {
  return (
    <ChartWorkspace
      name={name}
      sample={sample}
      tool={definition}
      engine={engine}
      options={OPTIONS}
      type="line"
      createWorker={() =>
        new Worker(new URL('../../engines/line-chart/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
    />
  );
}
