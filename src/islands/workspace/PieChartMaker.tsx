import definition from '../../registry/tools/pie-chart-maker';
import { engine } from '../../engines/pie-chart';
import type { OptionSpec } from './ToolWorkspace';
import {
  chartTexts,
  ChartWorkspace,
  combineOption,
  lookOptions,
  readOptions,
  sortOption,
} from './ChartWorkspace';

const OPTIONS: readonly OptionSpec[] = [
  ...chartTexts,
  {
    type: 'select',
    id: 'sliceLabels',
    label: 'On the slices',
    default: 'percent',
    choices: [
      { value: 'percent', label: 'Percentages' },
      { value: 'value', label: 'Values' },
      { value: 'names', label: 'Names outside' },
      { value: 'none', label: 'Nothing' },
    ],
  },
  sortOption('desc'),
  combineOption,
  ...lookOptions('standard'),
  ...readOptions,
  { type: 'checkbox', id: 'donut', label: 'Donut with the total', default: false },
];

export function PieChartMaker({ name, sample }: { name: string; sample: string }) {
  return (
    <ChartWorkspace
      name={name}
      sample={sample}
      tool={definition}
      engine={engine}
      options={OPTIONS}
      type="pie"
      createWorker={() =>
        new Worker(new URL('../../engines/pie-chart/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
    />
  );
}
