import type { ReactNode } from "react";

/* Hand-built SVG charts — pixel-perfect for Midnight Glass, zero deps. */

const gid = (prefix: string, color: string) =>
  `${prefix}-${color.replace(/[^a-z0-9]/gi, "")}`;

export function Ring({
  value,
  size = 132,
  stroke = 10,
  color = "var(--color-accent)",
  track = "rgba(20,24,34,0.08)",
  children,
}: {
  value: number; // 0..100
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const dash = (pct / 100) * c;
  const id = gid("ring", color);
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.55" />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          style={{ filter: `drop-shadow(0 0 6px ${color}99)`, transition: "stroke-dasharray 0.9s cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

function points(data: (number | null)[], w: number, h: number, pad = 3) {
  const vals = data.filter((d): d is number => d !== null);
  if (!vals.length) return [];
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const n = data.length;
  return data
    .map((d, i) => {
      if (d === null) return null;
      const x = n === 1 ? w / 2 : (i / (n - 1)) * (w - pad * 2) + pad;
      const y = h - pad - ((d - min) / span) * (h - pad * 2);
      return { x, y };
    })
    .filter((p): p is { x: number; y: number } => p !== null);
}

export function Sparkline({
  data,
  color = "var(--color-accent)",
  width = 240,
  height = 56,
  fill = true,
}: {
  data: (number | null)[];
  color?: string;
  width?: number;
  height?: number;
  fill?: boolean;
}) {
  const pts = points(data, width, height);
  if (pts.length < 2)
    return <div className="text-xs text-faint">not enough data yet</div>;
  const id = gid("spark", color);
  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1].x.toFixed(1)},${height} L${pts[0].x.toFixed(1)},${height} Z`;
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={area} fill={`url(#${id})`} />}
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ filter: `drop-shadow(0 0 4px ${color}77)` }}
      />
      {pts.length > 0 && (
        <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r={2.6} fill={color} />
      )}
    </svg>
  );
}

export function MiniBars({
  data,
  color = "var(--color-accent)",
  height = 56,
  width = 240,
}: {
  data: (number | null)[];
  color?: string;
  height?: number;
  width?: number;
}) {
  const vals = data.map((d) => d ?? 0);
  const max = Math.max(1, ...vals);
  const n = data.length;
  const gap = 2;
  const bw = (width - gap * (n - 1)) / n;
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      {vals.map((v, i) => {
        const bh = (v / max) * (height - 4);
        const x = i * (bw + gap);
        return (
          <rect
            key={i}
            x={x}
            y={height - bh}
            width={Math.max(1, bw)}
            height={bh}
            rx={Math.min(2, bw / 2)}
            fill={color}
            opacity={data[i] === null ? 0.12 : 0.55 + (v / max) * 0.45}
          />
        );
      })}
    </svg>
  );
}

/* Radar / pentagon for Big Five personality */
export function Radar({
  axes,
  size = 240,
  color = "var(--color-accent-2)",
}: {
  axes: { label: string; value: number }[]; // value 0..100
  size?: number;
  color?: string;
}) {
  const cx = size / 2;
  const cy = size / 2;
  const R = size / 2 - 30;
  const n = axes.length;
  const angle = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const pt = (i: number, rad: number) => ({
    x: cx + Math.cos(angle(i)) * rad,
    y: cy + Math.sin(angle(i)) * rad,
  });
  const id = gid("radar", color);
  const rings = [0.25, 0.5, 0.75, 1];
  const shape = axes
    .map((a, i) => {
      const p = pt(i, (a.value / 100) * R);
      return `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor={color} stopOpacity="0.5" />
          <stop offset="100%" stopColor={color} stopOpacity="0.12" />
        </radialGradient>
      </defs>
      {rings.map((rr, idx) => (
        <polygon
          key={idx}
          points={axes.map((_, i) => { const p = pt(i, R * rr); return `${p.x},${p.y}`; }).join(" ")}
          fill="none"
          stroke="rgba(20,24,34,0.07)"
          strokeWidth={1}
        />
      ))}
      {axes.map((_, i) => {
        const p = pt(i, R);
        return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="rgba(20,24,34,0.10)" />;
      })}
      <path d={`${shape} Z`} fill={`url(#${id})`} stroke={color} strokeWidth={2} style={{ filter: `drop-shadow(0 0 6px ${color}66)` }} />
      {axes.map((a, i) => {
        const p = pt(i, R + 16);
        const v = pt(i, (a.value / 100) * R);
        return (
          <g key={i}>
            <circle cx={v.x} cy={v.y} r={2.5} fill={color} />
            <text
              x={p.x}
              y={p.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="font-mono"
              fontSize={9}
              fill="var(--color-muted)"
            >
              {a.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
