/**
 * The one card of the tools that take a PDF, a video or a sound (ADR-111, ADR-113): what came out and
 * the one next step on top, the file on the left, the settings on the right. The settings are there
 * before a file is, so nothing moves when it arrives.
 */
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { IconName } from '../../icons/material-symbols';
import { useMediaQuery, useRoomy } from './hooks';
import { buttonClass } from '../../components/ui/variants';
import { ChooseButton, DropArea, FileHint, NoUpload } from './ImageInput';
import {
  OptionsList,
  ResetOptions,
  SettingsSheet,
  type OptionField,
  type OptionValue,
} from './OptionsBar';
import {
  toggleSettings,
  SettingsToggle,
  StatusRegion,
  ToolbarButton,
  WorkspaceFooter,
} from './parts';

interface Settings {
  options: readonly OptionField[];
  values: Readonly<Record<string, OptionValue>>;
  onChange: (id: string, value: OptionValue) => void;
  onReset: () => void;
  /** One or two that belong to the job: a phone shows them on the page instead of in the sheet. */
  isOnPage?: boolean;
}

interface Props {
  name: string;
  status: string;
  isEmpty: boolean;
  /** Names the buttons that are not the main one, for example "PDF actions". */
  actionsLabel: string;
  hint: { icon: IconName; title: string; text: string };
  choose: {
    label: string;
    /** Once there is a file, when that is another word. */
    again?: string;
    accept?: string;
    multiple?: boolean;
    onFiles: (files: File[]) => void;
    buttonRef?: RefObject<HTMLButtonElement | null>;
  };
  onSample?: () => void;
  /** Also with files in the list. */
  sampleStays?: boolean;
  onClear: () => void;
  /** While it works, nothing can be cleared. */
  isBusy?: boolean;
  /** What is being done, in the place of the headline. Screen readers hear it too. */
  progress?: string | null;
  /** For a progress that changes too often to be read out. */
  isQuiet?: boolean;
  headline: ReactNode;
  detail?: ReactNode;
  /** The one next step. */
  main: ReactNode;
  openIn?: ReactNode;
  /** A sound has no picture that would fill a tall card. */
  isLow?: boolean;
  messages?: ReactNode;
  settings?: Settings;
  /** Tools of its own that take the place of settings. A phone shows them once there is a file. */
  controls?: ReactNode;
  children: ReactNode;
}

export function FileStudio(props: Props) {
  const { isEmpty, choose, settings, controls, progress } = props;
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const isRoomy = useRoomy();
  const ownButton = useRef<HTMLButtonElement>(null);
  const button = choose.buttonRef ?? ownButton;
  const root = useRef<HTMLElement>(null);
  const last = useRef<{ element: Element; isMain: boolean } | null>(null);
  const wasEmpty = useRef(isEmpty);

  // The choose button moves with the first file, and the main one changes with each step. Focus
  // goes along instead of falling back to the top of the page (WCAG 2.4.3).
  useEffect(() => {
    const isMoved = wasEmpty.current !== isEmpty;
    wasEmpty.current = isEmpty;
    const gone = last.current;
    if (!gone || gone.element.isConnected || document.activeElement !== document.body) return;
    last.current = null;
    if (isMoved) button.current?.focus({ preventScroll: true });
    else if (gone.isMain)
      root.current
        ?.querySelector<HTMLElement>('.cdt-studio-main button')
        ?.focus({ preventScroll: true });
  });

  const hasSettings = settings !== undefined && settings.options.length > 0;
  const hasSide = hasSettings || controls !== undefined;
  const [isWanted, setWanted] = useState(false);
  // Only settings can be put away: the tools of an editor are the work itself.
  const canHide = isDesktop && !isEmpty && hasSettings && controls === undefined;
  const isHidden = canHide && isWanted;
  const chooseButton = (
    <ChooseButton
      label={isEmpty ? choose.label : (choose.again ?? choose.label)}
      multiple={choose.multiple ?? false}
      accept={choose.accept}
      onFiles={choose.onFiles}
      buttonRef={button}
    />
  );
  const sample = props.onSample && (
    <ToolbarButton icon="description" variant="neutral" onClick={props.onSample}>
      Try a sample
    </ToolbarButton>
  );
  const actions = !isEmpty && (
    <div role="group" aria-label={props.actionsLabel} className="cdt-studio-actions">
      {props.sampleStays && sample}
      <ToolbarButton
        icon="delete"
        variant="danger"
        disabled={props.isBusy ?? false}
        onClick={props.onClear}
      >
        Clear
      </ToolbarButton>
      {props.openIn}
    </div>
  );
  const onPage = settings?.options.filter((o) => o.isMain) ?? [];
  const side = hasSide && !isHidden && (isDesktop || !isEmpty || hasSettings) && (
    <div className="cdt-studio-side">
      <div className="cdt-studio-fixed">
        <div className="cdt-studio-options">
          {controls !== undefined && (isDesktop || !isEmpty) && (
            <div role="group" aria-label="Tools" className="cdt-studio-controls">
              {controls}
            </div>
          )}
          {hasSettings &&
            (isDesktop || settings.isOnPage ? (
              <div role="group" aria-label="Options">
                {isDesktop && (
                  <div className="cdt-studio-head">
                    <h2 className="flex-1 text-label-lg text-on-surface">Settings</h2>
                    <ResetOptions
                      options={settings.options}
                      values={settings.values}
                      onReset={settings.onReset}
                    />
                    {canHide && (
                      <button
                        type="button"
                        className={buttonClass('ghost', 'sm')}
                        aria-label="Hide settings"
                        data-settings-hide
                        onClick={(e) => toggleSettings(e.currentTarget, () => setWanted(true))}
                      >
                        Hide
                      </button>
                    )}
                  </div>
                )}
                <OptionsList {...settings} compact={isDesktop && !isRoomy} />
              </div>
            ) : (
              <>
                {onPage.length > 0 && (
                  <div role="group" aria-label="Main options" className="border-b border-border">
                    <OptionsList {...settings} options={onPage} />
                  </div>
                )}
                {onPage.length < settings.options.length && (
                  <SettingsSheet
                    {...settings}
                    options={settings.options.filter((o) => !o.isMain)}
                  />
                )}
              </>
            ))}
        </div>
        {actions}
      </div>
    </div>
  );

  return (
    <section
      ref={root}
      aria-label={`${props.name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={props.status}
      onFocus={(e) => {
        last.current = {
          element: e.target,
          isMain: e.target.closest('.cdt-studio-main') !== null,
        };
      }}
    >
      <div
        className="cdt-studio"
        data-low={props.isLow || undefined}
        data-empty={isEmpty || undefined}
        data-single={!hasSide || isHidden || undefined}
      >
        <div className="cdt-studio-stage">
          {props.messages}
          <StatusRegion>
            {progress && !props.isQuiet && <span className="sr-only">{progress}</span>}
          </StatusRegion>
          {!isEmpty && (
            <div className="cdt-studio-result">
              <div className="flex min-w-0 flex-1 basis-48 flex-col">
                <p className="text-title-lg wrap-anywhere text-on-surface" data-headline>
                  {progress || props.headline}
                </p>
                {props.detail && (
                  <div className="text-body-sm wrap-anywhere text-on-surface-secondary">
                    {props.detail}
                  </div>
                )}
              </div>
              {chooseButton}
              <span className="cdt-studio-main">{props.main}</span>
              {isHidden && (
                <SettingsToggle isHidden={isHidden} onToggle={() => setWanted(!isHidden)} />
              )}
              {!hasSide && actions}
            </div>
          )}
          <DropArea onFiles={choose.onFiles} compact={!isEmpty && !isDesktop}>
            {isEmpty && (
              <div className="flex flex-1 flex-col">
                <FileHint {...props.hint} />
                {/* In the middle of the box, so that a short laptop screen shows it. */}
                <div className="flex flex-wrap items-center justify-center gap-sm px-md pb-lg">
                  {chooseButton}
                  {sample}
                  <div className="flex basis-full justify-center pt-sm">
                    <NoUpload />
                  </div>
                </div>
              </div>
            )}
            {/* On a phone the settings come before a list of pages, which can be long. They keep this
                place when a file arrives, so that an open sheet stays open. */}
            {!isDesktop && side}
            {!isEmpty && props.children}
          </DropArea>
        </div>
        {isDesktop && side}
      </div>
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
