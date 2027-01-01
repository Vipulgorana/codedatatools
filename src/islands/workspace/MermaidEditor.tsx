import { useEffect, useRef, useState, type ReactNode } from 'react';
import { canvasBlob } from '../../lib/canvas-blob';
import { engine } from '../../engines/mermaid-source';
import { buttonClass } from '../../components/ui/variants';
import { copyPicture, saveBlob } from '../../workspace/deliver';
import { setInputSource } from '../../workspace/tool-use';
import { Icon } from './Icon';
import { loadRasterImage, SvgCanvas } from './ImagePreview';
import { BarSelect } from './OptionsBar';
import { Announcer, Message, ToolbarButton, WorkspaceFooter } from './parts';

const SAMPLES = {
  flowchart: {
    label: 'Flowchart',
    text: 'flowchart TD\n  A[Start] --> B{Signed in?}\n  B -- Yes --> C[Show dashboard]\n  B -- No --> D[Show sign-in page]\n  D --> B',
  },
  sequence: {
    label: 'Sequence',
    text: 'sequenceDiagram\n  Browser->>Server: GET /orders\n  Server->>Database: SELECT\n  Database-->>Server: rows\n  Server-->>Browser: 200 OK',
  },
  class: {
    label: 'Class',
    text: 'classDiagram\n  class Order {\n    +int id\n    +total() float\n  }\n  Customer "1" --> "*" Order',
  },
  state: {
    label: 'State',
    text: 'stateDiagram-v2\n  [*] --> Draft\n  Draft --> Sent\n  Sent --> Paid\n  Paid --> [*]',
  },
  er: {
    label: 'Entity relationship',
    text: 'erDiagram\n  CUSTOMER ||--o{ ORDER : places\n  ORDER ||--|{ LINE : contains',
  },
  gantt: {
    label: 'Gantt',
    text: 'gantt\n  dateFormat YYYY-MM-DD\n  title Release plan\n  section Build\n  Design :done, a1, 2026-03-02, 5d\n  Code :a2, after a1, 10d',
  },
} as const;

interface Drawing {
  markup: string;
  svg: Blob;
  width: number;
  height: number;
}

let count = 0;

async function draw(text: string, theme: 'default' | 'neutral' | 'dark'): Promise<Drawing> {
  // The library is very large, so it loads only on this page.
  const { default: mermaid } = await import('mermaid');
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme,
    // Text as SVG text, so that the picture also works as an image and as a PNG.
    htmlLabels: false,
    flowchart: { htmlLabels: false },
    fontFamily: 'Arial, sans-serif',
  });
  const { svg } = await mermaid.render(`cdt-mermaid-${++count}`, text);
  const root = new DOMParser().parseFromString(svg, 'text/html').querySelector('svg');
  if (!root) throw new Error('no drawing');
  const [, , width = 800, height = 600] = (root.getAttribute('viewBox') ?? '')
    .split(/\s+/)
    .map(Number);
  root.setAttribute('width', String(Math.ceil(width)));
  root.setAttribute('height', String(Math.ceil(height)));
  root.removeAttribute('style');
  const markup = new XMLSerializer().serializeToString(root);
  return {
    markup,
    svg: new Blob([markup], { type: 'image/svg+xml' }),
    width: Math.ceil(width),
    height: Math.ceil(height),
  };
}

export function MermaidEditor({ name }: { name: string; sample: string; slug: string }) {
  const [text, setText] = useState<string>(SAMPLES.flowchart.text);
  const [theme, setTheme] = useState<'default' | 'neutral' | 'dark'>('default');
  const [result, setResult] = useState<{ drawing?: Drawing; error?: string }>({});
  const [note, setNote] = useState('');

  useEffect(() => {
    let current = true;
    // Waits for a pause in typing.
    const timer = window.setTimeout(() => {
      if (text.trim() === '') return setResult({});
      const checked = engine(text, undefined, { progress: () => undefined });
      if (!checked.ok) return setResult({ error: checked.diagnostics[0]?.message ?? '' });
      draw(text, theme).then(
        (drawing) => current && setResult({ drawing }),
        (error: unknown) => {
          // Mermaid leaves its work area behind when it fails.
          document.getElementById(`dcdt-mermaid-${count}`)?.remove();
          const message = error instanceof Error ? error.message : '';
          if (current) setResult({ error: message.slice(0, 400) || 'The diagram has an error.' });
        },
      );
    }, 400);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [text, theme]);

  const { drawing, error } = result;

  const dialog = useRef<HTMLDialogElement>(null);
  const [large, setLarge] = useState(false);
  useEffect(() => {
    if (large) dialog.current?.showModal();
  }, [large]);

  async function picture({ svg, width, height }: Drawing): Promise<Blob> {
    const image = await loadRasterImage(svg);
    const scale = Math.min(2, 8000 / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('no canvas');
    context.fillStyle = theme === 'dark' ? '#1f2020' : '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await canvasBlob(canvas);
    if (!blob) throw new Error('no picture');
    return blob;
  }

  async function png(made: Drawing) {
    try {
      saveBlob(await picture(made), 'diagram.png');
      setNote('Downloaded diagram.png.');
    } catch {
      setNote('Your browser could not make a PNG. Download the SVG instead.');
    }
  }

  async function copy(made: Drawing) {
    try {
      await copyPicture(picture(made));
      setNote('Copied the picture.');
    } catch {
      setNote('Your browser blocked copying the picture. Download the PNG instead.');
    }
  }

  const canvas = (made: Drawing, enlarge?: ReactNode) => (
    <SvgCanvas
      markup={made.markup}
      width={made.width}
      height={made.height}
      alt="Preview of the diagram"
      initialBackdrop={theme === 'dark' ? 'black' : 'white'}
      // A new theme brings its own ground.
      key={theme === 'dark' ? 'dark' : 'light'}
      extra={enlarge}
    />
  );

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={
        drawing ? 'success' : error ? 'invalid' : text.trim() === '' ? 'empty' : 'running'
      }
    >
      <div className="overflow-hidden rounded-md border border-border-strong bg-surface">
        <div className="flex flex-wrap items-center gap-sm border-b border-border bg-surface-secondary px-md py-sm">
          <button
            type="button"
            className={buttonClass('primary', 'sm')}
            disabled={!drawing}
            onClick={() => drawing && void png(drawing)}
          >
            <Icon name="download" size={16} />
            Download PNG
          </button>
          <button
            type="button"
            className={buttonClass('secondary', 'sm')}
            disabled={!drawing}
            onClick={() => {
              if (!drawing) return;
              saveBlob(drawing.svg, 'diagram.svg');
              setNote('Downloaded diagram.svg.');
            }}
          >
            <Icon name="download" size={16} />
            Download SVG
          </button>
          <button
            type="button"
            className={buttonClass('secondary', 'sm')}
            disabled={!drawing}
            onClick={() => drawing && void copy(drawing)}
          >
            <Icon name="content_copy" size={16} />
            Copy picture
          </button>
          <button
            type="button"
            className={buttonClass('neutral', 'sm')}
            onClick={() => {
              setInputSource('sample');
              setText(SAMPLES.flowchart.text);
              setNote('');
            }}
          >
            <Icon name="description" size={16} />
            Sample
          </button>
          <button
            type="button"
            className={buttonClass('danger', 'sm')}
            onClick={() => {
              setText('');
              setResult({});
              setNote('');
            }}
          >
            <Icon name="delete" size={16} />
            Clear
          </button>
          <span className="flex-1" />
          <BarSelect
            label="Example"
            value=""
            onChange={(value) => {
              const sample = SAMPLES[value as keyof typeof SAMPLES];
              if (!sample) return;
              setInputSource('sample');
              setText(sample.text);
            }}
          >
            <option value="">Choose…</option>
            {Object.entries(SAMPLES).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </BarSelect>
          <BarSelect
            label="Theme"
            value={theme}
            onChange={(value) => setTheme(value as typeof theme)}
          >
            <option value="default">Default</option>
            <option value="neutral">Black and white</option>
            <option value="dark">Dark</option>
          </BarSelect>
        </div>
        {/* On a phone the drawing comes first; it is what a change is judged by. */}
        <div className="cdt-two-panes flex flex-col-reverse lg:grid lg:grid-cols-[2fr_3fr]">
          <label className="flex min-w-0 flex-col gap-xs p-md text-label-md text-on-surface-secondary">
            Diagram text
            <textarea
              value={text}
              rows={10}
              spellCheck={false}
              className="min-h-48 flex-1 resize-none rounded-base border border-border-input bg-surface px-md py-xs font-mono text-body-sm text-on-surface"
              onChange={(e) => {
                setText(e.target.value);
                setNote('');
              }}
            />
          </label>
          <div className="flex min-h-0 min-w-0 flex-col gap-sm border-border p-md max-lg:border-b lg:border-l">
            {error && (
              <Message tone="error" role="alert" title="The diagram could not be drawn.">
                <pre className="font-mono text-mono-sm whitespace-pre-wrap">{error}</pre>
              </Message>
            )}
            {drawing ? (
              <div className="cdt-drawing flex min-h-0 flex-1 flex-col gap-xs">
                {canvas(
                  drawing,
                  <ToolbarButton
                    icon="fullscreen"
                    variant="secondary"
                    onClick={() => setLarge(true)}
                  >
                    Enlarge
                  </ToolbarButton>,
                )}
              </div>
            ) : (
              !error &&
              text.trim() === '' && (
                <p className="text-body-sm text-on-surface-secondary">Your diagram shows here.</p>
              )
            )}
          </div>
        </div>
      </div>
      {large && drawing && (
        <dialog
          ref={dialog}
          aria-label="Large view of the diagram"
          className="m-auto flex h-[94dvh] w-[96vw] max-w-none flex-col gap-sm rounded-md border border-border-strong bg-surface p-md text-on-surface"
          onClose={() => setLarge(false)}
        >
          <div className="flex justify-end">
            <ToolbarButton icon="close" variant="secondary" onClick={() => dialog.current?.close()}>
              Close
            </ToolbarButton>
          </div>
          {canvas(drawing)}
        </dialog>
      )}
      {note && <p className="text-label-sm text-primary">{note}</p>}
      <Announcer message={note} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
