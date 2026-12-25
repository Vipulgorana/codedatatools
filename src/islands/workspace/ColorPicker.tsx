/** The color field of the browser with its label. */
export function ColorPicker(props: {
  label: string;
  value: string;
  onPick: (hex: string) => void;
}) {
  return (
    <label className="inline-flex items-center gap-sm text-label-md text-on-surface-secondary">
      <input
        type="color"
        className="h-control-md w-16 cursor-pointer rounded-base border border-border-input bg-surface p-xs"
        value={props.value}
        onChange={(e) => props.onPick(e.target.value)}
      />
      {props.label}
    </label>
  );
}
