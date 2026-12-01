// Overview charts — dependency-free SVG area charts (no chart library in
// the project). Range tabs are plain links (?range=) so they work without
// client JS. Values come from real DB rows; with no rows the chart draws a
// flat zero line with an honest "No data yet" note — never invented data.
import Link from "next/link";
import { CHART_RANGES, type ChartRange } from "@/lib/admin-ops";

function niceMax(max: number): number {
  if (max <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(max)));
  const n = max / pow;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return nice * pow;
}

function formatTick(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;
  return String(Math.round(v));
}

export function AreaChart({
  values,
  labels,
  color = "#0077FE",
  prefix = "",
  height = 220,
}: {
  values: number[];
  labels: string[];
  color?: string;
  prefix?: string;
  height?: number;
}) {
  const W = 720;
  const H = height;
  const PAD_L = 52;
  const PAD_R = 12;
  const PAD_T = 14;
  const PAD_B = 28;
  const max = niceMax(Math.max(...values, 0));
  const n = values.length;
  const x = (i: number) =>
    n <= 1 ? PAD_L : PAD_L + (i * (W - PAD_L - PAD_R)) / (n - 1);
  const y = (v: number) => PAD_T + (1 - v / max) * (H - PAD_T - PAD_B);
  const line = values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(n - 1).toFixed(1)},${H - PAD_B} L${x(0).toFixed(1)},${H - PAD_B} Z`;
  const last = values[n - 1] ?? 0;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f * 100) / 100);
  const labelEvery = Math.max(1, Math.ceil(n / 8));
  const gid = `ag-${color.replace("#", "")}`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      role="img"
      aria-label={`Chart, latest value ${prefix}${formatTick(last)}`}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={PAD_L}
            x2={W - PAD_R}
            y1={y(t)}
            y2={y(t)}
            stroke="#E7E7E7"
            strokeWidth="1"
            strokeDasharray="2 4"
          />
          <text x={PAD_L - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#1B2530" opacity="0.5">
            {prefix}
            {formatTick(t)}
          </text>
        </g>
      ))}
      <path d={area} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {n > 0 ? (
        <g>
          <circle cx={x(n - 1)} cy={y(last)} r="5" fill={color} stroke="#fff" strokeWidth="2" />
        </g>
      ) : null}
      {labels.map((l, i) =>
        i % labelEvery === 0 || i === n - 1 ? (
          <text
            key={i}
            x={x(i)}
            y={H - 8}
            textAnchor="middle"
            fontSize="11"
            fill="#1B2530"
            opacity="0.5"
          >
            {l}
          </text>
        ) : null,
      )}
    </svg>
  );
}

export function RangeTabs({
  range,
  base = "/admin",
}: {
  range: ChartRange;
  base?: string;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {CHART_RANGES.map((r) => (
        <Link
          key={r.value}
          href={`${base}?range=${r.value}`}
          aria-current={range === r.value ? "true" : undefined}
          className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
            range === r.value
              ? "bg-brand text-white"
              : "text-ink/55 hover:bg-brandsoft hover:text-ink"
          }`}
        >
          {r.label}
        </Link>
      ))}
    </div>
  );
}
