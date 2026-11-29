// A single decorative leaf. Colour comes from the text colour (currentColor).
export default function Leaf({ className = "" }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`pointer-events-none absolute ${className}`}>
      <path d="M50 3C84 26 92 62 50 97C8 62 16 26 50 3Z" fill="currentColor" />
      <g stroke="#4a0508" strokeOpacity=".4" strokeWidth="1.4" strokeLinecap="round" fill="none">
        <path d="M50 12V94" />
        <path d="M50 38L32 27M50 38L68 27M50 56L27 43M50 56L73 43M50 74L33 62M50 74L67 62" />
      </g>
    </svg>
  );
}
