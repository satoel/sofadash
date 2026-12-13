/**
 * The mark of design/logo: tiles that make a couch. The lit tile is always amber
 * and on the right; the rest takes the color of the text, so it fits any theme.
 */
export function Logo({ height }: { height: number }) {
  return (
    <svg
      class="logo"
      viewBox="32 72 192 112"
      width={(height * 12) / 7}
      height={height}
      aria-hidden="true"
    >
      <g fill="currentColor">
        <rect x="68" y="72" width="56" height="56" rx="14" />
        <rect x="68" y="136" width="120" height="24" rx="12" />
        <rect x="32" y="112" width="28" height="72" rx="12" />
        <rect x="196" y="112" width="28" height="72" rx="12" />
      </g>
      <rect x="132" y="72" width="56" height="56" rx="14" fill="#F5B95B" />
    </svg>
  );
}
