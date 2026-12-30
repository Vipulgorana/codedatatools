import definition from '../../registry/tools/line-graph-maker';
import { engine } from '../../engines/line-chart';
import type { OptionSpec } from './ToolWorkspace';
import { axisTexts, chartTexts, ChartWorkspace, lookOptions, readOptions } from './ChartWorkspace';

const OPTIONS: readonly OptionSpec[] = [
  {
    type: 'select',
    id: 'type',
    tab: 'Chart',
    label: 'Fill',
    buttons: true,
    default: 'line',
    choices: [
      { value: 'line', label: 'Lines only', icon: 'show_chart' },
      { value: 'area', label: 'Area below', icon: 'area_chart' },
    ],
  },
  ...chartTexts,
  ...axisTexts,
  ...lookOptions(),
  ...readOptions,
  {
    type: 'checkbox',
    id: 'zero',
    tab: 'Chart',
    label: 'Start at zero',
    hint: 'Off, the axis starts near the smallest value.',
    default: false,
  },
  {
    type: 'checkbox',
    id: 'log',
    tab: 'Chart',
    label: 'Logarithmic scale',
    hint: 'Equal steps multiply. Good for growth from small to very large.',
    default: false,
  },
  { type: 'checkbox', id: 'markers', tab: 'Chart', label: 'Mark the points', default: true },
  {
    type: 'checkbox',
    id: 'joinGaps',
    tab: 'Chart',
    label: 'Join gaps',
    hint: 'Draws the line across missing values.',
    default: false,
  },
  { type: 'checkbox', id: 'showValues', tab: 'Text', label: 'Show values', default: false },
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
