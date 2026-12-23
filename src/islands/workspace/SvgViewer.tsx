import { useState } from 'react';
import { engine, type SvgInfo } from '../../engines/svg-viewer';
import svgViewer from '../../registry/tools/svg-viewer';
import { SvgCanvas } from './ImagePreview';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

const SIZE_FROM = {
  attributes: 'from width and height',
  viewBox: 'from the viewBox',
  default: 'browser default',
};
const pixels = (n: number) => Number(n.toFixed(2)).toLocaleString('en-US');

function SvgResult({ info }: { info: SvgInfo }) {
  const most = info.elements.slice(0, 4).map(([name, count]) => `${name} ${count}`);
  const facts = [
    ['Size', `${pixels(info.width)} × ${pixels(info.height)} px (${SIZE_FROM[info.sizeFrom]})`],
    ['viewBox', info.viewBox ?? 'none'],
    ['Elements', `${info.elementCount.toLocaleString('en-US')} (${most.join(', ')})`],
    ...(info.title ? [['Title', info.title]] : []),
  ];
  return (
    <div className="flex min-h-full flex-col gap-sm lg:h-full">
      <dl
        className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-md gap-y-xs text-body-sm"
        data-svg-facts
      >
        {facts.map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="text-on-surface-secondary">{term}</dt>
            <dd className="break-words font-mono text-mono-sm">{value}</dd>
          </div>
        ))}
      </dl>
      {info.drawable !== null && (
        <SvgCanvas markup={info.drawable} width={info.width} height={info.height} />
      )}
    </div>
  );
}

export function SvgViewer({ name, sample }: { name: string; sample: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: svgViewer.limits,
    inputLabel: 'SVG code',
    outputLabel: 'Result',
    language: 'xml',
    outputView: {
      label: 'Drawing',
      textLabel: 'SVG',
      regionLabel: 'Drawing and details',
      render: (data) => <SvgResult info={data as SvgInfo} />,
    },
    sampleInput: sample,
    processLabel: 'Show SVG',
    processIcon: 'image',
    validLabel: 'SVG shown',
    invalidLabel: 'Not shown',
    downloadName: 'image.svg',
    downloadUploadedSuffix: '.svg',
    downloadMime: 'image/svg+xml;charset=utf-8',
    accept: '.svg,.xml,.txt,image/svg+xml',
    inputPlaceholder: 'Paste SVG code, or drop an .svg file',
    outputPlaceholder: 'The drawing will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/svg-viewer/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
