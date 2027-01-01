import { buttonClass } from '../../components/ui/variants';
import { engine, type RatioData } from '../../engines/aspect-ratio';
import { Choices, inputClass } from './answer-parts';
import {
  FormConvertWorkspace,
  type FormConvertConfig,
  type FormValues,
} from './FormConvertWorkspace';

const SHAPES = [
  [16, 9, 1920, 1080],
  [9, 16, 1080, 1920],
  [1, 1, 1080, 1080],
  [4, 5, 1080, 1350],
  [4, 3, 1600, 1200],
] as const;

const tidy = (n: number) => String(Math.round(n * 100) / 100);

/** The other side of the new size, or nothing while a number is missing. */
function otherSide(values: FormValues): string {
  const w = Number(values['width']);
  const h = Number(values['height']);
  const size = Number(values['size']);
  if (!(w > 0 && h > 0 && size > 0)) return '';
  return tidy(values['side'] === 'width' ? (size * h) / w : (size * w) / h);
}

function SizeInput(props: {
  label: string;
  unit: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="relative flex min-w-0 flex-1">
      <input
        inputMode="decimal"
        aria-label={props.label}
        className={`${inputClass} pr-12 font-mono`}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-sm -translate-y-1/2 text-body-sm text-on-surface-secondary"
      >
        {props.unit}
      </span>
    </label>
  );
}

function Fields({ values, set }: { values: FormValues; set: (patch: FormValues) => void }) {
  const byWidth = values['side'] === 'width';
  const other = otherSide(values);
  const group = (title: string, children: React.ReactNode) => (
    <fieldset className="flex flex-col gap-xs">
      <legend className="mb-xs text-label-md text-on-surface-secondary">{title}</legend>
      <div className="flex gap-xs">{children}</div>
    </fieldset>
  );
  return (
    <>
      {group(
        'Size you have',
        <>
          <SizeInput
            label="Width"
            unit="wide"
            value={String(values['width'])}
            onChange={(width) => set({ width })}
          />
          <SizeInput
            label="Height"
            unit="high"
            value={String(values['height'])}
            onChange={(height) => set({ height })}
          />
        </>,
      )}
      <Choices
        label="Or start with a shape"
        value={`${values['width']}x${values['height']}`}
        choices={SHAPES.map(([a, b, w, h]) => ({ value: `${w}x${h}`, label: `${a}:${b}` }))}
        onChoose={(size) => {
          const [width = '', height = ''] = size.split('x');
          set({ width, height });
        }}
      />
      {group(
        'Size you want',
        <>
          <SizeInput
            label="New width"
            unit="wide"
            value={byWidth ? String(values['size']) : other}
            onChange={(size) => set({ side: 'width', size })}
          />
          <SizeInput
            label="New height"
            unit="high"
            value={byWidth ? other : String(values['size'])}
            onChange={(size) => set({ side: 'height', size })}
          />
        </>,
      )}
      <p className="text-body-sm text-on-surface-secondary">
        Fill in one. The other follows, so the picture is not stretched.
      </p>
    </>
  );
}

/** The two sizes drawn to one scale, and more sizes of the same shape. */
function Frames({ values, set }: { values: FormValues; set: (patch: FormValues) => void }) {
  const w = Number(values['width']);
  const h = Number(values['height']);
  const other = Number(otherSide(values));
  const size = Number(values['size']);
  const [nw, nh] = values['side'] === 'width' ? [size, other] : [other, size];
  const scale = Math.min(280 / Math.max(w, nw || 0), 170 / Math.max(h, nh || 0));
  const box = (a: number, b: number) => ({ width: a * scale, height: b * scale });
  return (
    <div className="flex flex-col gap-md">
      <div
        className="relative max-w-full"
        style={box(Math.max(w, nw || 0), Math.max(h, nh || 0))}
        aria-hidden="true"
      >
        <div
          className="absolute bottom-0 left-0 rounded-sm border-2 border-dashed border-border-input"
          style={box(w, h)}
        />
        {other > 0 && (
          <div
            className="absolute bottom-0 left-0 rounded-sm border-2 border-primary bg-primary-container"
            style={box(nw, nh)}
          />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-xs">
        <span className="text-label-md text-on-surface-secondary">Same shape:</span>
        {[3840, 2560, 1920, 1280, 640].map((width) => (
          <button
            key={width}
            type="button"
            className={buttonClass('secondary', 'sm')}
            onClick={() => set({ side: 'width', size: String(width) })}
          >
            {width} × {tidy((width * h) / w)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function AspectRatioCalculator({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    resultHeading: 'Ratio and size',
    fields: [
      { type: 'text', id: 'width', label: 'Width', default: '1920' },
      { type: 'text', id: 'height', label: 'Height', default: '1080' },
      { type: 'text', id: 'side', label: 'Set the new', default: 'width' },
      { type: 'text', id: 'size', label: 'New width or height', default: '1280' },
    ],
    form: (values, set) => <Fields values={values} set={set} />,
    convert: (values) => {
      const size = String(values['size']).trim();
      const result = engine(
        `${String(values['width']).trim()}x${String(values['height']).trim()}${size ? ` ${values['side']} ${size}` : ''}`,
        undefined,
        { progress: () => undefined },
      );
      if (!result.ok)
        return { ok: false, message: result.diagnostics[0]?.message ?? 'Check the values.' };
      const data = result.data as RatioData;
      const ratio = data.rows.find((row) => row.id === 'ratio')?.value ?? '';
      return {
        ok: true,
        rows: data.rows,
        hero: data.rows.some((row) => row.id === 'scaled')
          ? { row: 'scaled', sentence: `keeps the shape ${ratio}` }
          : { row: 'ratio' },
        visual: (set) => <Frames values={values} set={set} />,
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
