import { useEffect, useRef, useState } from 'react';
import { buttonClass } from '../../components/ui/variants';
import { beeps, type MorseData } from '../../engines/morse';
import { Icon } from './Icon';
import { Select } from './OptionsBar';

const SPEEDS = [
  { value: '5', label: 'Very slow' },
  { value: '10', label: 'Slow' },
  { value: '15', label: 'Normal' },
  { value: '25', label: 'Fast' },
];
/** Longer messages are cut, so that a pasted book does not fill the audio queue. */
const MAX_BEEPS = 3000;

/** The translation, and the code as sound. The tone is made in the browser, no file is loaded. */
export function MorsePlayer({ data }: { data: MorseData }) {
  const [speed, setSpeed] = useState('15');
  const [playing, setPlaying] = useState(false);
  const context = useRef<AudioContext | null>(null);

  const stop = () => {
    void context.current?.close();
    context.current = null;
    setPlaying(false);
  };
  // A new text ends the old sound.
  useEffect(
    () => () => {
      void context.current?.close();
      context.current = null;
      setPlaying(false);
    },
    [data.morse],
  );

  const play = () => {
    const audio = new AudioContext();
    context.current = audio;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = 600;
    volume.gain.value = 0;
    tone.connect(volume).connect(audio.destination);
    // One dot at 20 words a minute lasts 60 milliseconds.
    const unit = 1.2 / Number(speed);
    const start = audio.currentTime + 0.1;
    let end = start;
    for (const beep of beeps(data.morse).slice(0, MAX_BEEPS)) {
      const on = start + beep.start * unit;
      end = on + beep.length * unit;
      // The short ramps avoid a click at each end.
      volume.gain.setTargetAtTime(0.4, on, 0.004);
      volume.gain.setTargetAtTime(0, end, 0.004);
    }
    tone.onended = () => {
      if (context.current === audio) stop();
    };
    tone.start();
    tone.stop(end + 0.1);
    setPlaying(true);
  };

  return (
    <div className="flex flex-col gap-md p-md">
      <div className="flex flex-wrap items-end gap-md">
        <button
          type="button"
          className={buttonClass('secondary', 'md')}
          onClick={playing ? stop : play}
        >
          <Icon name={playing ? 'stop_circle' : 'volume_up'} size={16} />
          {playing ? 'Stop' : 'Play sound'}
        </button>
        <label className="flex items-center gap-sm text-label-md text-on-surface-secondary">
          Speed
          <Select value={speed} onChange={(e) => setSpeed(e.target.value)}>
            {SPEEDS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </label>
      </div>
      <p
        className="font-mono text-title-md break-words whitespace-pre-wrap text-on-editor"
        data-morse-text
      >
        {data.text}
      </p>
    </div>
  );
}
