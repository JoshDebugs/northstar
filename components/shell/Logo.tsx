export function Logo({ size = 28 }: { size?: number }) {
  // a tiny constellation: a hub wired to four satellite nodes
  const hub = { x: 16, y: 16 };
  const sats = [
    { x: 6, y: 7, c: "var(--color-body)", r: 2.4 },
    { x: 26, y: 8, c: "var(--color-mind)", r: 2.4 },
    { x: 7, y: 26, c: "var(--color-people)", r: 2.4 },
    { x: 26, y: 25, c: "var(--color-craft)", r: 2.4 },
  ];
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <g stroke="var(--color-border-strong)" strokeWidth="1.1">
        {sats.map((s, i) => (
          <line key={i} x1={hub.x} y1={hub.y} x2={s.x} y2={s.y} />
        ))}
        <line x1={sats[0].x} y1={sats[0].y} x2={sats[1].x} y2={sats[1].y} />
        <line x1={sats[2].x} y1={sats[2].y} x2={sats[3].x} y2={sats[3].y} />
      </g>
      {sats.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={s.c} />
      ))}
      <circle cx={hub.x} cy={hub.y} r="4" fill="var(--color-accent)" />
      <circle cx={hub.x} cy={hub.y} r="4" fill="none" stroke="#fff" strokeWidth="1.4" />
    </svg>
  );
}

export function Wordmark({ size = 26 }: { size?: number }) {
  return (
    <div className="flex items-center gap-2">
      <Logo size={size} />
      <span className="font-display text-[17px] font-bold tracking-tight text-brand">NorthStar</span>
    </div>
  );
}
