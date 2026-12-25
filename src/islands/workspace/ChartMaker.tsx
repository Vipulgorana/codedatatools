import definition from '../../registry/tools/chart-maker';
import { engine } from '../../engines/chart-maker';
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
    label: 'Chart',
    default: 'bar',
    choices: [
      { value: 'bar', label: 'Columns' },
      { value: 'hbar', label: 'Bars' },
      { value: 'line', label: 'Line' },
      { value: 'area', label: 'Area' },
      { value: 'pie', label: 'Pie' },
      { value: 'scatter', label: 'Scatter plot' },
    ],
  },
  ...chartTexts,
  ...axisTexts,
  arrangeOption,
  sortOption('none'),
  combineOption,
  ...lookOptions(),
  ...readOptions,
  { type: 'checkbox', id: 'showValues', label: 'Show values', default: false },
];

export function ChartMaker({ name, sample }: { name: string; sample: string }) {
  return (
    <ChartWorkspace
      name={name}
      sample={sample}
      tool={definition}
      engine={engine}
      options={OPTIONS}

      createWorker={() =>
        new Worker(new URL('../../engines/chart-maker/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
    />
  );
}
