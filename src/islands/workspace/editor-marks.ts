/** Marks ranges of the text, such as the matches of a pattern. An edit moves the marks along. */
import { RangeSetBuilder, StateEffect, StateField, type Extension } from '@codemirror/state';
import { Decoration, EditorView, WidgetType, type DecorationSet } from '@codemirror/view';

export interface TextMark {
  from: number;
  /** The same as `from` for a match without characters, which is shown as a bar. */
  to: number;
}

class EmptyMark extends WidgetType {
  override eq(): boolean {
    return true;
  }
  toDOM(): HTMLElement {
    const bar = document.createElement('span');
    bar.className = 'cm-mark-empty';
    bar.setAttribute('aria-hidden', 'true');
    return bar;
  }
}

// Two shades in turn, so that neighbouring matches do not look like one.
const SHADES = ['cm-mark-a', 'cm-mark-b'].map((name) => Decoration.mark({ class: name }));
const EMPTY = Decoration.widget({ widget: new EmptyMark(), side: 1 });

/** `marks` must be in order and must not overlap. Marks beyond the end of the text are left out. */
export function decorate(marks: readonly TextMark[], length: number): DecorationSet {
  const set = new RangeSetBuilder<Decoration>();
  marks.forEach(({ from, to }, i) => {
    if (to > length) return;
    const shade = SHADES[i % SHADES.length];
    set.add(from, to, from === to || !shade ? EMPTY : shade);
  });
  return set.finish();
}

export const setMarks = StateEffect.define<readonly TextMark[]>();

export const textMarks: Extension = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(shown, tr) {
    for (const effect of tr.effects)
      if (effect.is(setMarks)) return decorate(effect.value, tr.newDoc.length);
    return shown.map(tr.changes);
  },
  provide: (field) => EditorView.decorations.from(field),
});
