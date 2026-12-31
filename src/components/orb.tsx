/** The mark of the assistant: eight glass petals around a metal ball. Only decoration, so it is hidden from screen readers. */
export function Orb({ className = "size-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id="orb-petal" x2="1" y2="1">
          <stop stopColor="#ff9168" />
          <stop offset=".4" stopColor="#ff542d" stopOpacity=".85" />
          <stop offset=".75" stopColor="#ffbb91" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff5ec" />
        </linearGradient>
        <radialGradient id="orb-ball" cx=".35" cy=".2">
          <stop stopColor="white" />
          <stop offset=".55" stopColor="#c5d5db" />
          <stop offset=".8" stopColor="#5a4645" />
          <stop offset="1" stopColor="#ffd9cc" />
        </radialGradient>
      </defs>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
        <ellipse key={angle} cx="50" cy="31" rx="15" ry="26" fill="url(#orb-petal)" stroke="#ffdec5" strokeWidth=".7" transform={`rotate(${angle} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="14" fill="url(#orb-ball)" />
    </svg>
  );
}
