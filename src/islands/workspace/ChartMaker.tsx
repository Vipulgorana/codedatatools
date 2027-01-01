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
    tab: 'Chart',
    label: 'Chart',
    buttons: true,
    default: 'bar',
    choices: [
      { value: 'bar', label: 'Columns', icon: 'bar_chart', hint: 'Compare amounts' },
      { value: 'hbar', label: 'Bars', icon: 'bar_chart', hint: 'Good for long names' },
      { value: 'line', label: 'Line', icon: 'show_chart', hint: 'Changes over time' },
      { value: 'area', label: 'Area', icon: 'area_chart', hint: 'A total over time' },
      { value: 'pie', label: 'Pie', icon: 'pie_chart', hint: 'Shares of a whole' },
      { value: 'scatter', label: 'Scatter', icon: 'scatter_plot', hint: 'How two numbers relate' },
    ],
  },
  ...chartTexts,
  ...axisTexts,
  arrangeOption,
  sortOption('none'),
  combineOption,
  ...lookOptions(),
  ...readOptions,
  { type: 'checkbox', id: 'showValues', tab: 'Text', label: 'Show values', default: false },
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
