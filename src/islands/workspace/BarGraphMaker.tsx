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
    tab: 'Chart',
    label: 'Direction',
    buttons: true,
    default: 'bar',
    choices: [
      { value: 'bar', label: 'Upright', icon: 'bar_chart' },
      { value: 'hbar', label: 'Sideways', icon: 'bar_chart', hint: 'Good for long names' },
    ],
  },
  ...chartTexts,
  ...axisTexts,
  arrangeOption,
  sortOption('none'),
  combineOption,
  ...lookOptions(),
  ...readOptions,
  { type: 'checkbox', id: 'showValues', tab: 'Text', label: 'Show values', default: true },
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
