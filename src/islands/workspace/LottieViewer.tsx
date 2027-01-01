import { useState } from 'react';
import { engine, MAX_BYTES, type LottieInfo } from '../../engines/lottie-read';
import type { Diagnostic } from '../../workspace/contracts';
import { readClipboard } from '../../workspace/deliver';
import { useHandover } from './hooks';
import { ChooseButton, DropArea } from './ImageInput';
import { LottiePlayer } from './LottiePlayer';
import { Announcer, Message, ToolbarButton, WorkspaceFooter } from './parts';

interface Opened {
  /** A new one for every file, so that the player starts again with its own settings. */
  id: number;
  /** Start of the name of a saved frame. */
  name: string;
  text: string;
  info?: LottieInfo;
  notes: readonly Diagnostic[];
  error?: string;
}

let count = 0;

function read(text: string, name = 'animation'): Opened {
  const result = engine(text, undefined, { progress: () => undefined });
  const opened = { id: ++count, name, text };
  return result.ok
    ? { ...opened, info: result.data as LottieInfo, notes: result.diagnostics }
    : { ...opened, notes: [], error: result.diagnostics[0]?.message ?? '' };
}

export function LottieViewer({ name, sample }: { name: string; sample: string; slug: string }) {
  const [opened, setOpened] = useState<Opened>();
  const [state, setState] = useState<'running' | 'success' | 'failed'>('running');
  const [notice, setNotice] = useState('');

  function open(text: string, fileName?: string) {
    setState('running');
    setNotice('');
    setOpened(read(text, fileName));
  }

  async function openFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setNotice('');
      setOpened({
        id: ++count,
        name: '',
        text: '',
        notes: [],
        error: 'The animation is larger than 10 MB.',
      });
      return;
    }
    try {
      open(await file.text(), file.name.replace(/\.\w+$/, '') || undefined);
    } catch {
      setNotice('The file could not be read.');
    }
  }

  async function paste() {
    try {
      const text = await readClipboard();
      if (text.trim()) open(text);
      else setNotice('The clipboard is empty.');
    } catch {
      setNotice('The browser blocked clipboard access. Choose the file instead.');
    }
  }

  useHandover({
    getTexts: () => [opened?.text ?? ''],
    receive: ({ texts }) => {
      if (texts[0]) open(texts[0]);
    },
    // The button that was pressed is gone with the last tool.
    run: ({ from }) => {
      if (from)
        document
          .querySelector<HTMLElement>('[data-workspace] [data-action="choose"]')
          ?.focus({ preventScroll: true });
    },
  });

  const { info, error, notes = [] } = opened ?? {};
  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={error ? 'invalid' : info ? state : 'empty'}
    >
      <DropArea compact onFiles={(files) => void openFile(files[0])}>
        <div className="flex flex-col gap-sm rounded-md border border-border bg-surface-secondary p-md">
          <div className="flex flex-wrap items-center gap-sm">
            <ChooseButton
              label={info ? 'Choose another animation' : 'Choose animation'}
              isAgain={info !== undefined}
              multiple={false}
              accept=".json,.lottie,application/json"
              onFiles={(files) => void openFile(files[0])}
            />
            <ToolbarButton icon="content_paste" onClick={() => void paste()}>
              Paste
            </ToolbarButton>
            <ToolbarButton
              variant="neutral"
              icon="description"
              onClick={() => open(sample, 'sample')}
            >
              Sample
            </ToolbarButton>
            <p className="text-body-sm text-on-surface-secondary">
              Or drop a Lottie .json file here.
            </p>
          </div>
        </div>
      </DropArea>
      <p role="status" className="text-body-sm text-on-surface-secondary empty:sr-only">
        {notice}
      </p>
      {error && <Message tone="error" role="alert" title={error} />}
      {notes.map((one) => (
        <Message key={one.code} tone={one.severity === 'info' ? 'info' : 'warning'}>
          {one.message}
        </Message>
      ))}
      <Announcer message={notes.map((one) => one.message).join(' ')} />
      {opened && info && (
        <LottiePlayer key={opened.id} info={info} fileName={opened.name} onState={setState} />
      )}
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
