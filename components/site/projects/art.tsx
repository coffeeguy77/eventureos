/** A small drawing for each project card on the dark band (no photos needed). */
export function ProjectArt({ slug }: { slug: string }) {
  if (slug === "measure-kit") {
    return (
      <svg viewBox="0 0 520 200" className="block h-auto w-full" role="img" aria-label="A deck plan with glass panels and posts, and a stud frame">
        <rect x="20" y="18" width="200" height="10" fill="#C8F560" opacity=".9" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].map((i) => <line key={i} x1={20 + i * 10} y1="18" x2={20 + i * 10} y2={i % 5 ? 23 : 28} stroke="#0F0B1E" strokeWidth="1" />)}
        <rect x="20" y="48" width="200" height="8" fill="#b98f5c" /><rect x="20" y="164" width="200" height="8" fill="#b98f5c" />
        {[20, 62, 104, 146, 188, 212].map((x, i) => <rect key={x} x={x} y="56" width="8" height="108" fill={i === 0 || i === 5 ? "#7d5c35" : "#f2c230"} />)}
        <line x1="20" y1="186" x2="220" y2="186" stroke="#7fb0ff" strokeWidth="1.5" />
        <line x1="270" y1="30" x2="500" y2="30" stroke="#55574f" strokeWidth="10" />
        <path d="M282 30 V170 H488 V30" fill="none" stroke="#7fc0d6" strokeWidth="7" strokeDasharray="56 6" />
        <rect x="379" y="164" width="12" height="12" fill="#ecebe4" />
        <circle cx="282" cy="30" r="6" fill="#ff7a63" />
        <text x="385" y="150" textAnchor="middle" fill="#ecebe4" fontFamily="ui-monospace,monospace" fontSize="13">4×900 · 50</text>
      </svg>
    );
  }
  return null;
}
