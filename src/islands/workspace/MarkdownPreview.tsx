/**
 * Draws a Markdown document tree as React elements (ADR-055, SECURITY.md §3). No markup is parsed
 * here: text becomes text nodes, and only the element names written in this file can appear. HTML from
 * the source is shown as text, images are named but not loaded, and links open in a new tab.
 */
import { createElement, memo, type ReactNode } from 'react';
import { isSafeAddress, type Block, type Inline } from '../../engines/markdown-render/ast';
import type { MarkdownData } from '../../engines/markdown-render';
import { isComment } from '../../engines/markdown-render/html';

/** Above this many elements each update would hold up typing (TESTING.md, Markdown Viewer). */
export const MAX_PREVIEW_NODES = 50_000;

/** Only addresses that lead away from this site; a relative one has no page to go to here. */
const opensInNewTab = (href: string): boolean =>
  isSafeAddress(href) && /^(?:https?:\/\/|mailto:|tel:)/i.test(href);

function inline(items: readonly Inline[]): ReactNode[] {
  return items.map((item, key) => {
    switch (item.type) {
      case 'text':
        return item.text;
      case 'softbreak':
        return ' ';
      case 'code':
        return <code key={key}>{item.text}</code>;
      case 'break':
        return <br key={key} />;
      case 'emphasis':
        return <em key={key}>{inline(item.children)}</em>;
      case 'strong':
        return <strong key={key}>{inline(item.children)}</strong>;
      case 'strike':
        return <del key={key}>{inline(item.children)}</del>;
      case 'tag':
        return createElement(item.name, { key }, ...inline(item.children));
      case 'html':
        return item.text.startsWith('<!--') ? null : (
          <span key={key} className="font-mono text-mono-sm">
            {item.text}
          </span>
        );
      case 'image':
        return (
          <span key={key} className="cdt-md-image" title={item.src}>
            Image: {item.alt || item.src || 'no description'}
          </span>
        );
      case 'link':
        return opensInNewTab(item.href) ? (
          <a
            key={key}
            href={item.href}
            title={item.title || item.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
          >
            {inline(item.children)}
          </a>
        ) : (
          <span
            key={key}
            className="underline decoration-dotted"
            title={`${item.href || 'Empty address'} (not a link in this preview)`}
          >
            {inline(item.children)}
          </span>
        );
    }
  });
}

/** Wide code and tables scroll sideways, so a keyboard user must be able to reach them. */
const codeBlock = (text: string, key: number): ReactNode => (
  // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
  <pre key={key} tabIndex={0}>
    <code>{text}</code>
  </pre>
);

function block(b: Block, key: number): ReactNode {
  switch (b.type) {
    case 'paragraph':
      return <p key={key}>{inline(b.children)}</p>;
    case 'heading':
      return createElement(`h${b.level}`, { key }, ...inline(b.children));
    case 'code':
      return codeBlock(b.text, key);
    case 'html':
      return isComment(b) ? null : codeBlock(b.text, key);
    case 'rule':
      return <hr key={key} />;
    case 'quote':
      return <blockquote key={key}>{b.children.map(block)}</blockquote>;
    case 'list': {
      const items = b.items.map((item, i) => (
        <li key={i} className={item.checked === undefined ? undefined : 'cdt-md-task'}>
          {item.checked !== undefined && (
            <input
              type="checkbox"
              checked={item.checked}
              disabled
              aria-label={item.checked ? 'Done' : 'Not done'}
            />
          )}
          {item.children.map((child, j) =>
            b.tight && child.type === 'paragraph' ? (
              <div key={j}>{inline(child.children)}</div>
            ) : (
              block(child, j)
            ),
          )}
        </li>
      ));
      return b.ordered ? (
        <ol key={key} start={b.start}>
          {items}
        </ol>
      ) : (
        <ul key={key}>{items}</ul>
      );
    }
    case 'table': {
      const align = (i: number) =>
        ({ left: 'text-left', center: 'text-center', right: 'text-right' })[b.align[i] ?? 'left'];
      return (
        // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
        <div key={key} className="overflow-x-auto" role="group" aria-label="Table" tabIndex={0}>
          <table>
            <thead>
              <tr>
                {b.head.map((cell, i) => (
                  <th key={i} scope="col" className={align(i)}>
                    {inline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, i) => (
                    <td key={i} className={align(i)}>
                      {inline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
  }
}

/** Memoised on the result object: the workspace renders on every cursor move, the document does not. */
export const MarkdownPreview = memo(function MarkdownPreview({ data }: { data: MarkdownData }) {
  if (data.nodes > MAX_PREVIEW_NODES)
    return (
      <p>
        No preview: the document has more than {MAX_PREVIEW_NODES.toLocaleString('en-US')} elements.
        The HTML is complete.
      </p>
    );
  return <div className="cdt-prose cdt-md">{data.blocks.map(block)}</div>;
});
