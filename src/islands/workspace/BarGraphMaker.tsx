import definition from '../../registry/tools/bar-graph-maker';
import { engine } from '../../engines/bar-chart';
import type { OptionSpec } from './ToolWorkspace';
import {
  arrangeOption,
  axisTexts,
  chartTexts,
  ChartWorkspace,
  combineOption,
  lookOptions,
  readOptions,
  sortOption,
} from './ChartWorkspace';

const OPTIONS: readonly OptionSpec[] = [
  {
    type: 'select',
    id: 'type',
    label: 'Direction',
    default: 'bar',
    choices: [
      { value: 'bar', label: 'Upright' },
      { value: 'hbar', label: 'Sideways' },
    ],
  },
  ...chartTexts,
  ...axisTexts,
  arrangeOption,
  sortOption('none'),
  combineOption,
  ...lookOptions(),
  ...readOptions,
  { type: 'checkbox', id: 'showValues', label: 'Show values', default: true },
];

export function BarGraphMaker({ name, sample }: { name: string; sample: string }) {
  return (
    <ChartWorkspace
      name={name}
      sample={sample}
      tool={definition}
      engine={engine}
      options={OPTIONS}
      type="bar"
      createWorker={() =>
        new Worker(new URL('../../engines/bar-chart/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
    />
  );
}
