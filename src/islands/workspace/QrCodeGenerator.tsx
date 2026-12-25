import { useId, useState, type ReactNode } from 'react';
import { canvasBlob } from '../../lib/canvas-blob';
import { buttonClass, fieldClass } from '../../components/ui/variants';
import {
  contactText,
  engine,
  lookProblem,
  qrPath,
  qrSvg,
  wifiText,
  type Contact,
  type QrData,
  type QrLevel,
  type WifiAccess,
  type WifiSecurity,
} from '../../engines/qr-code';
import { Select } from './OptionsBar';
import { Announcer, Message, ToolbarButton, WorkspaceFooter } from './parts';

const KINDS = { text: 'Link or text', wifi: 'Wi-Fi', contact: 'Contact' } as const;
type Kind = keyof typeof KINDS;

const LEVELS: Record<QrLevel, string> = {
  L: 'Low, smallest code',
  M: 'Medium',
  Q: 'High',
  H: 'Highest, for print',
};
const SIZES = [256, 512, 1024, 2048];
const MARGINS = [0, 1, 2, 4];
const NO_WIFI: WifiAccess = { ssid: '', password: '', security: 'WPA', hidden: false };
const NO_CONTACT: Contact = { first: '', last: '', company: '', phone: '', email: '', website: '' };

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Field(props: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-xs">
      <label htmlFor={id} className="text-label-md text-on-surface-secondary">
        {props.label}
      </label>
      {props.children(id)}
    </div>
  );
}

function TextField(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'tel' | 'email' | 'url';
}) {
  return (
    <Field label={props.label}>
      {(id) => (
        <input
          id={id}
          type={props.type ?? 'text'}
          autoComplete="off"
          spellCheck={false}
          className={`${fieldClass} min-h-control-md`}
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
        />
      )}
    </Field>
  );
}

function ColorField(props: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <Field label={props.label}>
      {(id) => (
        <input
          id={id}
          type="color"
          className="h-control-md w-full cursor-pointer rounded-base border border-border-input bg-surface p-xs"
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
        />
      )}
    </Field>
  );
}

export function QrCodeGenerator({ name }: { name: string; sample: string; slug: string }) {
  const [kind, setKind] = useState<Kind>('text');
  const [text, setText] = useState('https://codedatatools.com');
  const [wifi, setWifi] = useState(NO_WIFI);
  const [contact, setContact] = useState(NO_CONTACT);
  const [level, setLevel] = useState<QrLevel>('M');
  const [dark, setDark] = useState('#000000');
  const [light, setLight] = useState('#ffffff');
  const [clear, setClear] = useState(false);
  const [margin, setMargin] = useState(4);
  const [size, setSize] = useState(1024);
  const [note, setNote] = useState('');

  const content = kind === 'text' ? text : kind === 'wifi' ? wifiText(wifi) : contactText(contact);
  const untouched =
    (kind === 'wifi' && wifi.ssid === '' && wifi.password === '') ||
    (kind === 'contact' && content === '') ||
    (kind === 'text' && text === '');
  const result = untouched ? null : engine(content, { level }, { progress: () => undefined });
  const data = result?.ok ? (result.data as QrData) : null;
  const look = { dark, light: clear ? null : light, margin };
  const side = data ? data.size + 2 * margin : 0;
  // Whole pixels per module keep the edges sharp, so the picture can differ a little from the choice.
  const scale = side ? Math.max(1, Math.round(size / side)) : 1;
  const pixels = side * scale;
  const reason = 'there is no code yet';

  const drawPng = async (): Promise<Blob | null> => {
    if (!data) return null;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = pixels;
    const context = canvas.getContext('2d');
    if (!context) return null;
    if (look.light) {
      context.fillStyle = look.light;
      context.fillRect(0, 0, pixels, pixels);
    }
    context.fillStyle = dark;
    data.dark.forEach((row, y) =>
      row.forEach((on, x) => {
        if (on) context.fillRect((x + margin) * scale, (y + margin) * scale, scale, scale);
      }),
    );
    return canvasBlob(canvas);
  };
  const savePng = async () => {
    const blob = await drawPng();
    if (!blob) return setNote('Your browser could not make the PNG. Try a smaller size, or SVG.');
    save(blob, 'qr-code.png');
    setNote('Downloaded qr-code.png.');
  };
  const saveSvg = () => {
    if (!data) return;
    save(new Blob([qrSvg(data, { ...look, size })], { type: 'image/svg+xml' }), 'qr-code.svg');
    setNote('Downloaded qr-code.svg.');
  };
  const copyPng = async () => {
    try {
      const blob = await drawPng();
      if (!blob) throw new Error('no PNG');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setNote('Copied the picture.');
    } catch {
      setNote('Copying was blocked by the browser. Use Download PNG.');
    }
  };

  const set = (change: () => void) => {
    setNote('');
    change();
  };
  const error = result && !result.ok ? (result.diagnostics[0]?.message ?? '') : '';
  const problem = data ? lookProblem(look) : null;
  const info = data ? result?.diagnostics[0]?.message : undefined;
  const contactField = (label: string, key: keyof Contact, type?: 'tel' | 'email' | 'url') => (
    <TextField
      label={label}
      value={contact[key]}
      {...(type && { type })}
      onChange={(value) => set(() => setContact({ ...contact, [key]: value }))}
    />
  );

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={data ? 'success' : error ? 'invalid' : 'empty'}
    >
      <div className="grid overflow-hidden rounded-md border border-border bg-surface-secondary lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className="flex min-w-0 flex-col gap-lg p-md lg:p-lg">
          <div role="group" aria-label="What the code holds" className="flex flex-wrap gap-xs">
            {(Object.keys(KINDS) as Kind[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={kind === id}
                className={buttonClass('secondary', 'md')}
                onClick={() => set(() => setKind(id))}
              >
                {KINDS[id]}
              </button>
            ))}
          </div>

          {kind === 'text' && (
            <Field label="Link or text">
              {(id) => (
                <textarea
                  id={id}
                  rows={4}
                  spellCheck={false}
                  className={`${fieldClass} resize-y font-mono`}
                  value={text}
                  onChange={(e) => set(() => setText(e.target.value))}
                />
              )}
            </Field>
          )}
          {kind === 'wifi' && (
            <div className="grid gap-md sm:grid-cols-2">
              <TextField
                label="Network name"
                value={wifi.ssid}
                onChange={(ssid) => set(() => setWifi({ ...wifi, ssid }))}
              />
              <Field label="Security">
                {(id) => (
                  <Select
                    id={id}
                    className="min-h-control-md w-full"
                    value={wifi.security}
                    onChange={(e) =>
                      set(() => setWifi({ ...wifi, security: e.target.value as WifiSecurity }))
                    }
                  >
                    <option value="WPA">WPA, WPA2 or WPA3</option>
                    <option value="WEP">WEP (old)</option>
                    <option value="nopass">No password</option>
                  </Select>
                )}
              </Field>
              {wifi.security !== 'nopass' && (
                <TextField
                  label="Password"
                  value={wifi.password}
                  onChange={(password) => set(() => setWifi({ ...wifi, password }))}
                />
              )}
              <label className="inline-flex min-h-control-md items-center gap-sm self-end text-label-md">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={wifi.hidden}
                  onChange={(e) => set(() => setWifi({ ...wifi, hidden: e.target.checked }))}
                />
                Hidden network
              </label>
            </div>
          )}
          {kind === 'contact' && (
            <div className="grid gap-md sm:grid-cols-2">
              {contactField('First name', 'first')}
              {contactField('Last name', 'last')}
              {contactField('Phone', 'phone', 'tel')}
              {contactField('Email', 'email', 'email')}
              {contactField('Company', 'company')}
              {contactField('Website', 'website', 'url')}
            </div>
          )}

          <div className="grid grid-cols-2 gap-md border-t border-border pt-lg sm:grid-cols-3">
            <Field label="Error correction">
              {(id) => (
                <Select
                  id={id}
                  className="min-h-control-md w-full"
                  value={level}
                  onChange={(e) => set(() => setLevel(e.target.value as QrLevel))}
                >
                  {Object.entries(LEVELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Margin">
              {(id) => (
                <Select
                  id={id}
                  className="min-h-control-md w-full"
                  value={margin}
                  onChange={(e) => set(() => setMargin(Number(e.target.value)))}
                >
                  {MARGINS.map((value) => (
                    <option key={value} value={value}>
                      {value === 0 ? 'None' : value === 4 ? '4 (standard)' : value}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Picture size">
              {(id) => (
                <Select
                  id={id}
                  className="min-h-control-md w-full"
                  value={size}
                  onChange={(e) => set(() => setSize(Number(e.target.value)))}
                >
                  {SIZES.map((value) => (
                    <option key={value} value={value}>
                      {`${value} px`}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <ColorField label="Code color" value={dark} onChange={(v) => set(() => setDark(v))} />
            {!clear && (
              <ColorField
                label="Background"
                value={light}
                onChange={(v) => set(() => setLight(v))}
              />
            )}
            <label className="inline-flex min-h-control-md items-center gap-sm self-end text-label-md">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={clear}
                onChange={(e) => set(() => setClear(e.target.checked))}
              />
              No background
            </label>
          </div>
        </div>

        <div
          className="flex min-w-0 flex-col gap-md border-border bg-surface p-md max-lg:border-t lg:border-l lg:p-lg"
          data-panel="output"
        >
          <div className="mx-auto flex aspect-square w-full max-w-80 items-center justify-center rounded-sm border border-border bg-image-checker">
            {data ? (
              <svg
                role="img"
                aria-label={`QR code with ${data.size} squares on each side`}
                viewBox={`0 0 ${side} ${side}`}
                shapeRendering="crispEdges"
                className="size-full"
                data-qr-code
              >
                {look.light && <path fill={look.light} d={`M0 0h${side}v${side}H0z`} />}
                <path fill={dark} d={qrPath(data, margin)} />
              </svg>
            ) : (
              <p className="p-lg text-center text-body-sm text-on-surface-secondary">
                {error ? 'No code with this content.' : 'The code appears here while you type.'}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-sm">
            <button
              type="button"
              className={`${buttonClass('primary', 'md')} grow`}
              aria-disabled={data ? undefined : 'true'}
              onClick={() => void (data && savePng())}
            >
              Download PNG
            </button>
            <ToolbarButton
              icon="download"
              variant="secondary"
              disabled={!data}
              reason={reason}
              onClick={saveSvg}
            >
              Download SVG
            </ToolbarButton>
            <ToolbarButton
              icon="content_copy"
              disabled={!data}
              reason={reason}
              onClick={() => void copyPng()}
            >
              Copy
            </ToolbarButton>
          </div>
          {data && (
            <p className="text-body-sm text-on-surface-secondary" data-qr-info>
              PNG: {pixels.toLocaleString('en-US')} × {pixels.toLocaleString('en-US')} px. The code
              has {data.size} squares on each side.
            </p>
          )}
          {note && <p className="text-body-sm">{note}</p>}
          <Announcer message={note} />
          {error && <Message tone="error" role="alert" title={error} />}
          {problem && <Message tone="warning" title={problem} />}
          {info && <Message tone="info" title={info} />}
        </div>
      </div>
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
