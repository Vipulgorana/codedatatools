/** Plays one animation. The library draws it as SVG elements and runs no code from the file (ADR-106). */
import { useEffect, useRef, useState } from 'react';
import type { AnimationItem } from 'lottie-web';
import { describeLottie, type LottieInfo } from '../../engines/lottie-read';
import { frameScales, frameSize } from '../../engines/lottie-read/frame';
import { canvasBlob } from '../../lib/canvas-blob';
import { buttonClass } from '../../components/ui/variants';
import { saveBlob } from '../../workspace/deliver';
import { Icon } from './Icon';
import { freeCanvas, makeCanvas } from './imageCanvas';
import { loadSvgImage } from './ImagePreview';
import { BarSelect, Select } from './OptionsBar';
import { Announcer, Message } from './parts';

const SPEEDS = ['0.25', '0.5', '1', '1.5', '2', '3'];
const BACKGROUNDS = {
  none: { label: 'None', fill: null, className: 'bg-image-checker' },
  white: { label: 'White', fill: '#ffffff', className: 'bg-white' },
  black: { label: 'Black', fill: '#000000', className: 'bg-black' },
  color: { label: 'Other color', fill: null, className: '' },
} as const;
type Background = keyof typeof BACKGROUNDS;
/** A damaged file can stop the player without a message. */
const START_LIMIT_MS = 10_000;

/** The picture on screen as a file that stands alone. */
function frameMarkup(drawing: SVGSVGElement, width: number, height: number): string {
  const copy = drawing.cloneNode(true) as SVGSVGElement;
  copy.removeAttribute('style');
  copy.setAttribute('width', String(width));
  copy.setAttribute('height', String(height));
  return new XMLSerializer().serializeToString(copy);
}

export function LottiePlayer({
  info,
  fileName,
  onState,
}: {
  info: LottieInfo;
  fileName: string;
  onState: (state: 'success' | 'failed') => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const player = useRef<AnimationItem | null>(null);
  const report = useRef(onState);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState('');
  const [playing, setPlaying] = useState(false);
  const [frame, setFrame] = useState(0);
  const [speed, setSpeed] = useState('1');
  const [loop, setLoop] = useState(true);
  const [background, setBackground] = useState<Background>('none');
  const [color, setColor] = useState('#1f6feb');
  const [scale, setScale] = useState(1);
  const [note, setNote] = useState('');
  const last = info.frames - 1;
  const scales = frameScales(info.width, info.height);
  const chosen = scales.includes(scale) ? scale : (scales[0] ?? 1);
  const size = frameSize(info.width, info.height, chosen);

  useEffect(() => {
    report.current = onState;
  });

  useEffect(() => {
    let item: AnimationItem | null = null;
    let current = true;
    const fail = () => {
      if (!current) return;
      window.clearTimeout(timer);
      item?.pause();
      setPlaying(false);
      setProblem('The player could not draw this animation. The file may be damaged.');
      report.current('failed');
    };
    const timer = window.setTimeout(fail, START_LIMIT_MS);
    // The library is needed only once there is an animation.
    import('lottie-web/build/player/lottie_light').then(({ default: lottie }) => {
      if (!current || !stage.current) return;
      // Someone who asked for less motion starts the animation themselves.
      const autoplay = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      item = lottie.loadAnimation({
        container: stage.current,
        renderer: 'svg',
        loop: true,
        autoplay,
        // The player writes into its data, and React may start it twice.
        animationData: structuredClone(info.animation),
      });
      player.current = item;
      item.addEventListener('error', fail);
      item.addEventListener('data_failed', fail);
      item.addEventListener('complete', () => setPlaying(false));
      item.addEventListener('enterFrame', () => {
        if (item) setFrame(Math.min(info.frames - 1, Math.floor(item.currentFrame)));
      });
      item.addEventListener('DOMLoaded', () => {
        if (!current) return;
        window.clearTimeout(timer);
        setReady(true);
        setPlaying(autoplay);
        report.current('success');
      });
    }, fail);
    return () => {
      current = false;
      window.clearTimeout(timer);
      item?.destroy();
      player.current = null;
    };
  }, [info]);

  useEffect(() => {
    if (stage.current) stage.current.style.backgroundColor = background === 'color' ? color : ''; // CSSOM: allowed by CSP
  }, [background, color]);

  function toggle() {
    const item = player.current;
    if (!item) return;
    if (playing) item.pause();
    // Without Repeat it stops on the last frame, and Play starts over.
    else if (frame >= last) item.goToAndPlay(0, true);
    else item.play();
    setPlaying(!playing);
  }

  function show(next: number) {
    player.current?.goToAndStop(next, true);
    setPlaying(false);
    setFrame(next);
  }

  async function save() {
    const drawing = stage.current?.querySelector('svg');
    if (!drawing) return;
    player.current?.pause();
    setPlaying(false);
    try {
      const image = await loadSvgImage(frameMarkup(drawing, size.width, size.height));
      const { canvas, context } = makeCanvas(size.width, size.height);
      const fill = background === 'color' ? color : BACKGROUNDS[background].fill;
      if (fill) {
        context.fillStyle = fill;
        context.fillRect(0, 0, size.width, size.height);
      }
      context.drawImage(image, 0, 0, size.width, size.height);
      const blob = await canvasBlob(canvas);
      freeCanvas(canvas);
      if (!blob) throw new Error('no PNG');
      const name = `${fileName}-frame-${frame + 1}.png`;
      saveBlob(blob, name);
      setNote(`Downloaded ${name}.`);
    } catch {
      setNote('Your browser could not make a PNG of this frame. Try a smaller size.');
    }
  }

  return (
    <div className="flex flex-col gap-md">
      {problem && <Message tone="error" role="alert" title={problem} />}
      <div
        ref={stage}
        role="img"
        aria-label={info.name ? `Animation: ${info.name}` : 'Your animation'}
        className={`h-[min(56dvh,460px)] lg:h-[clamp(11rem,calc(100dvh-25rem),460px)] overflow-hidden rounded-md border border-border p-sm ${BACKGROUNDS[background].className}`}
        data-stage
      />
      <div className="flex flex-col gap-sm rounded-md border border-border bg-surface-secondary p-md">
        <div className="flex items-center gap-md">
          <button
            type="button"
            className={`${buttonClass('primary', 'md')} min-w-28`}
            aria-disabled={ready ? undefined : 'true'}
            onClick={() => ready && toggle()}
            data-action="play"
          >
            <Icon name={playing ? 'pause' : 'play_arrow'} size={18} />
            {playing ? 'Pause' : 'Play'}
          </button>
          <input
            type="range"
            min={0}
            max={last}
            step={1}
            value={frame}
            disabled={!ready}
            aria-label="Frame"
            aria-valuetext={`Frame ${frame + 1} of ${info.frames}`}
            className="min-h-control min-w-0 flex-1 accent-primary"
            onChange={(e) => show(Number(e.target.value))}
          />
          <span
            className="min-w-[9ch] text-right font-mono text-mono-sm text-on-surface-secondary tabular-nums"
            data-frame
          >
            {frame + 1} / {info.frames}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-lg gap-y-xs">
          <BarSelect
            label="Speed"
            value={speed}
            onChange={(value) => {
              setSpeed(value);
              player.current?.setSpeed(Number(value));
            }}
          >
            {SPEEDS.map((value) => (
              <option key={value} value={value}>
                {value}×
              </option>
            ))}
          </BarSelect>
          <BarSelect
            label="Background"
            value={background}
            onChange={(value) => setBackground(value as Background)}
          >
            {Object.entries(BACKGROUNDS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </BarSelect>
          {background === 'color' && (
            <input
              type="color"
              aria-label="Background color"
              value={color}
              className="h-control w-12 cursor-pointer rounded-base border border-border-input bg-surface"
              onChange={(e) => setColor(e.target.value)}
            />
          )}
          <label className="inline-flex min-h-control cursor-pointer items-center gap-sm text-label-md text-on-surface select-none">
            <input
              type="checkbox"
              className="cdt-switch"
              checked={loop}
              onChange={(e) => {
                setLoop(e.target.checked);
                player.current?.setLoop(e.target.checked);
              }}
            />
            Repeat
          </label>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-md">
        <button
          type="button"
          className={buttonClass('secondary', 'md')}
          aria-disabled={ready ? undefined : 'true'}
          onClick={() => ready && void save()}
        >
          <Icon name="download" size={18} />
          Save frame as PNG
        </button>
        <Select
          aria-label="PNG size"
          value={chosen}
          onChange={(e) => setScale(Number(e.target.value))}
        >
          {scales.map((value) => {
            const { width, height } = frameSize(info.width, info.height, value);
            return (
              <option key={value} value={value}>
                {width} × {height} px
              </option>
            );
          })}
        </Select>
        <span className="text-label-sm text-primary">{note}</span>
      </div>
      <Announcer message={note} />
      <dl
        className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-md gap-y-xs text-body-sm"
        data-lottie-facts
      >
        {describeLottie(info).map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="text-on-surface-secondary">{term}</dt>
            <dd className="font-mono text-mono-sm break-words text-on-surface">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
