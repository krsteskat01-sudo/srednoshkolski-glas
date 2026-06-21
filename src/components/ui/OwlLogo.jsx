// ── OwlLogo — brand mascot ───────────────────────────────────────────────────
// Geometric line-art owl reading a book (the "глас" signature, the way Reddit
// uses Snoo beside its wordmark). Strokes use `currentColor` so the icon picks
// up the brand color from whatever wraps it; the pupils use the accent token.
//
// Props:
//   size   — px height (default 30); width scales to the icon's aspect ratio
//   className / style — passthrough for layout & animation hooks
export default function OwlLogo({ size = 30, className = '', style, ...rest }) {
  return (
    <svg
      className={`owl-logo ${className}`}
      style={style}
      height={size}
      width={(size * 104) / 118}
      viewBox="0 0 104 118"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label="Средношколски глас"
      {...rest}
    >
      {/* ── Spark / 4-point star above the head ── */}
      <g className="owl-spark" strokeWidth="3">
        <line x1="52" y1="22" x2="52" y2="6" />
        <line x1="52" y1="4"  x2="52" y2="2" strokeWidth="6" />
        <line x1="40" y1="11" x2="45" y2="15" />
        <line x1="64" y1="11" x2="59" y2="15" />
        <line x1="35" y1="22" x2="42" y2="23" />
        <line x1="69" y1="22" x2="62" y2="23" />
        <line x1="44" y1="6"  x2="47" y2="10" />
        <line x1="60" y1="6"  x2="57" y2="10" />
      </g>

      {/* ── Pointed ear tufts at the top corners ── */}
      <path d="M31 36 L 28 24 L 40 31 Z" fill="currentColor" stroke="none" />
      <path d="M73 36 L 76 24 L 64 31 Z" fill="currentColor" stroke="none" />

      {/* ── Head dome + body silhouette: rounded shoulders, pointed tail ── */}
      <path d="M52 24
               C 40 24 32 29 28 34
               C 25 38 24 43 24 49
               L 24 86
               C 24 92 27 96 31 100
               L 52 110
               L 73 100
               C 77 96 80 92 80 86
               L 80 49
               C 80 43 79 38 76 34
               C 72 29 64 24 52 24 Z" />

      {/* ── Forehead arc (dome) between the eyes ── */}
      <path d="M31 41 C 38 33 66 33 73 41" />

      {/* ── Eyes ── */}
      <circle cx="41" cy="48" r="12" />
      <circle cx="63" cy="48" r="12" />
      <circle cx="43" cy="48" r="4.6" className="owl-pupil" fill="var(--accent)" stroke="none" />
      <circle cx="65" cy="48" r="4.6" className="owl-pupil" fill="var(--accent)" stroke="none" />

      {/* ── Beak ── */}
      <path d="M47 60 L 52 65 L 57 60" />

      {/* ── Wing: feathered chevron on the left ── */}
      <path d="M41 67 L 18 73 L 18 82 L 33 92" />
      <line x1="23" y1="75" x2="37" y2="73" />
      <line x1="23" y1="87" x2="34" y2="86" />

      {/* ── Open book in front of the body ── */}
      <path d="M41 67 L 52 73 L 63 67 L 63 91 L 52 97 L 41 91 Z" />
      <line x1="52" y1="73" x2="52" y2="97" />

      {/* ── "2" digit on the book cover (the №2 mark) ── */}
      <path d="M47 79 C 47 76 56 76 56 80.5 C 56 84 47 86 47 89 L 57 89"
            strokeWidth="3.2" />
    </svg>
  )
}
