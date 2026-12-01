// The "Spor" mark: a disc with a three-pixel trail behind it — the one bit
// of pixel play in an otherwise photographic identity. Drawn at three
// optical sizes; below ~18 px tall three pixels turn to mush, so the small
// sizes use fewer, bigger ones. Same geometry as app/icon.svg.
//
//   <SporLogo />                       mark + wordmark, for the header
//   <SporLogo wordmark={false} />      mark only
//   <SporLogo onDark />                brighter trail for dark/photo grounds

type Props = {
  /** Rendered height of the mark in px. The SVG picks its detail level from it. */
  size?: number;
  wordmark?: boolean;
  onDark?: boolean;
  /** Mark colour. Defaults to the flame accent. */
  color?: string;
  className?: string;
};

export function SporMark({ size = 22, onDark = false, color = "var(--color-dd-flame)" }: Omit<Props, "wordmark" | "className">) {
  const width = (size * 40) / 22;
  if (size < 11) {
    return (
      <svg width={width} height={size} viewBox="0 0 40 22" aria-hidden="true" focusable="false">
        <rect x="0" y="7" width="8" height="8" fill={color} opacity="0.75" />
        <ellipse cx="26" cy="11" rx="14" ry="8" fill={color} />
      </svg>
    );
  }
  if (size < 18) {
    return (
      <svg width={width} height={size} viewBox="0 0 40 22" aria-hidden="true" focusable="false">
        <rect x="0" y="9" width="5" height="5" fill={color} opacity={onDark ? 0.65 : 0.5} />
        <rect x="7" y="6" width="6" height="6" fill={color} opacity={onDark ? 0.9 : 0.8} />
        <ellipse cx="27" cy="11" rx="12" ry="6.5" fill={color} />
        <ellipse cx="27" cy="10" rx="7" ry="2.6" fill="#FFFFFF" opacity="0.35" />
      </svg>
    );
  }
  const o = onDark ? [0.45, 0.65, 0.85] : [0.35, 0.55, 0.75];
  return (
    <svg width={width} height={size} viewBox="0 0 40 22" aria-hidden="true" focusable="false">
      <rect x="0" y="9" width="3" height="3" fill={color} opacity={o[0]} />
      <rect x="5" y="7" width="3" height="3" fill={color} opacity={o[1]} />
      <rect x="9" y="11" width="4" height="4" fill={color} opacity={o[2]} />
      <ellipse cx="27" cy="11" rx="12" ry="5.5" fill={color} />
      <ellipse cx="27" cy="10" rx="7" ry="2.4" fill="#FFFFFF" opacity="0.35" />
    </svg>
  );
}

export function SporLogo({ size = 22, wordmark = true, onDark = false, color, className }: Props) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <SporMark size={size} onDark={onDark} color={color} />
      {wordmark && (
        <span
          className="font-display font-bold lowercase leading-none"
          style={{ fontSize: size, letterSpacing: "-0.035em" }}
        >
          discdrop
        </span>
      )}
    </span>
  );
}
