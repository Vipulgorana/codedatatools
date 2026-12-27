import { useState } from 'react';
import {
  buildPackedViewerTree,
  getPackedKeyLabel,
  getPackedValueText,
  type PackedViewerTree,
} from '../../engines/json-viewer';

/** Rows drawn per object or list, so that a long one does not freeze the page. */
const STEP = 200;

/**
 * A read-only tree of the formatted result. It reads the text with the viewer's lossless parser, so
 * long numbers look as they do in the input. Open and closed rows are native `<details>`.
 */
export default function JsonTree({ text }: { text: string }) {
  const result = buildPackedViewerTree(text);
  if (!result.ok)
    return <p className="text-body-sm">This result is too large or too deep to show as a tree.</p>;
  const tree = result.tree;
  return (
    <ul className="font-mono text-mono-sm" data-json-tree>
      <Node tree={tree} id={tree.rootId} startsOpen />
    </ul>
  );
}

function Node({
  tree,
  id,
  startsOpen = false,
}: {
  tree: PackedViewerTree;
  id: number;
  startsOpen?: boolean;
}) {
  const [open, setOpen] = useState(startsOpen);
  const [shown, setShown] = useState(STEP);
  const label = (
    <>
      <span className="text-on-surface-secondary">{getPackedKeyLabel(tree, id)}: </span>
      <span>{getPackedValueText(tree, id)}</span>
    </>
  );
  if ((tree.firstChild[id] ?? -1) < 0) return <li className="pl-md break-all">{label}</li>;
  const children: number[] = [];
  let more = false;
  if (open)
    for (let c = tree.firstChild[id] ?? -1; c >= 0; c = tree.nextSibling[c] ?? -1) {
      if (children.length === shown) {
        more = true;
        break;
      }
      children.push(c);
    }
  return (
    <li>
      <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary className="min-h-6 cursor-pointer">{label}</summary>
        <ul className="ml-sm border-l border-border pl-sm">
          {children.map((c) => (
            <Node key={c} tree={tree} id={c} />
          ))}
          {more && (
            <li>
              <button
                type="button"
                className="cursor-pointer text-primary underline"
                onClick={() => setShown(shown + STEP)}
              >
                Show more
              </button>
            </li>
          )}
        </ul>
      </details>
    </li>
  );
}
