import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from './Icon';
import { findZones, zoneChoices, type ZoneChoice } from './timeZones';

/** Searchable list of time zones (WAI-ARIA combobox with a list). */
export function TimeZoneField(props: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Shown while nothing is chosen. */
  placeholder?: string;
}) {
  const [choices] = useState(zoneChoices);
  /** What is being typed; absent while the list is closed. */
  const [query, setQuery] = useState<string>();
  const [active, setActive] = useState(0);
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const isOpen = query !== undefined;
  const found = isOpen ? findZones(choices, query) : [];
  const chosen = choices.find((c) => c.value === props.value);

  function showActive(index: number) {
    setActive(index);
    window.requestAnimationFrame(() =>
      listRef.current?.children[index]?.scrollIntoView({ block: 'nearest' }),
    );
  }
  function open() {
    if (isOpen) return;
    setQuery('');
    showActive(
      Math.max(
        0,
        choices.findIndex((c) => c.value === props.value),
      ),
    );
  }
  function choose(choice: ZoneChoice | undefined) {
    if (choice) props.onChange(choice.value);
    setQuery(undefined);
  }
  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) return open();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      if (found.length > 0) showActive((active + step + found.length) % found.length);
    } else if (e.key === 'Enter' && isOpen) {
      e.preventDefault(); // chooses, and does not submit the form
      choose(found[active]);
    } else if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      setQuery(undefined);
    }
  }

  return (
    <div className="relative flex flex-col gap-xs">
      <label htmlFor={props.id} className="text-label-md text-on-surface-secondary">
        {props.label}
      </label>
      <span className="relative flex">
        <input
          id={props.id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={isOpen && found[active] ? `${listId}-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          className="min-h-control-md w-full rounded-base border border-border-input bg-surface py-xs pr-xl pl-md text-body-sm text-on-surface"
          value={query ?? chosen?.label ?? props.value}
          placeholder={isOpen ? 'Search city or region' : props.placeholder}
          onClick={open}
          onFocus={open}
          onBlur={() => setQuery(undefined)}
          onKeyDown={onKeyDown}
          onChange={(e) => {
            setQuery(e.target.value);
            showActive(0);
          }}
        />
        <Icon
          name="keyboard_arrow_down"
          size={18}
          className="pointer-events-none absolute top-1/2 right-sm -translate-y-1/2 text-on-surface-secondary"
        />
      </span>
      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={props.label}
        hidden={!isOpen}
        className="absolute top-full z-20 mt-xs max-h-72 w-full min-w-64 overflow-y-auto rounded-md border border-border-strong bg-surface p-xs shadow-overlay"
      >
        {found.map((choice, i) => (
          // The keyboard is handled by the field, which keeps the focus.
          // eslint-disable-next-line jsx-a11y-x/click-events-have-key-events
          <li
            key={choice.value}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            className={`flex min-h-8 cursor-pointer items-center rounded-sm px-sm text-body-sm text-on-surface pointer-coarse:min-h-11 ${
              i === active ? 'bg-primary-container' : 'hover:bg-surface-secondary'
            } ${choice.value === props.value ? 'font-semibold' : ''}`}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => choose(choice)}
          >
            {choice.label}
          </li>
        ))}
        {isOpen && found.length === 0 && (
          <li
            role="option"
            aria-selected="false"
            aria-disabled="true"
            className="px-sm py-xs text-body-sm text-on-surface-secondary"
          >
            No time zone with this name. Try a large city in the same zone.
          </li>
        )}
      </ul>
    </div>
  );
}
