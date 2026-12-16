import { icons, ICON_VIEWBOX, type IconName } from '../../icons/material-symbols';

/** Decorative inline SVG icon (same vendored Material Symbols as the Astro <Icon>). */
export function Icon({
  name,
  size = 18,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox={ICON_VIEWBOX}
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={`inline-block shrink-0 align-middle ${className ?? ''}`}
    >
      <path d={icons[name]} />
    </svg>
  );
}
