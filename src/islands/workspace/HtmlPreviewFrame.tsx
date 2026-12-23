/**
 * The only place where user HTML becomes a document (ADR-050, SECURITY.md §3). ESLint bans `srcdoc`
 * everywhere else. The empty `sandbox` gives the document an opaque origin without scripts, forms,
 * pop-ups, downloads or top-level navigation. Adding a sandbox token needs a new ADR.
 *
 * Remount it (React `key`) for every new document: replacing `srcdoc` on a live frame would add an
 * entry to the browser history.
 */
export type PreviewWidth = 'full' | 'tablet' | 'phone';

/** Tablet width is a real 768px, so its container has to scroll sideways when it is narrower. */
const WIDTH: Record<PreviewWidth, string> = {
  full: 'w-full',
  tablet: 'w-[768px]',
  phone: 'w-full max-w-[390px]',
};

export function HtmlPreviewFrame(props: { document: string; title: string; width: PreviewWidth }) {
  return (
    <iframe
      sandbox=""
      srcDoc={props.document}
      title={props.title}
      referrerPolicy="no-referrer"
      data-preview-frame
      className={`mx-auto block h-full border border-border-input bg-white scheme-light ${WIDTH[props.width]}`}
    />
  );
}
