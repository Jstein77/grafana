import { useMemo, useState, type ReactElement } from 'react';

export interface Series {
  name: string;
  color: string;
  values: number[];
  kind?: 'line' | 'bar' | 'area';
  dashed?: boolean;
  stack?: string;
}

interface ChartProps {
  labels: string[];
  series: Series[];
  selected: number;
  onSelect: (i: number) => void;
  format: (v: number) => string;
  height?: number;
  target?: { value: number; label: string };
  yMin?: number;
  yMax?: number;
}

const W = 560;
const PAD = { top: 12, right: 12, bottom: 26, left: 48 };

function niceTicks(min: number, max: number, count = 4): number[] {
  const span = max - min || 1;
  const step0 = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) ?? step0;
  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + 1e-9; v += step) ticks.push(Number(v.toFixed(10)));
  return ticks;
}

export function TrendChart({ labels, series, selected, onSelect, format, height = 220, target, yMin, yMax }: ChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const n = labels.length;
  const innerW = W - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;

  const { lo, hi, stacks } = useMemo(() => {
    const stacks: { [k: string]: number[] } = {};
    for (const s of series) {
      if (s.stack) {
        stacks[s.stack] ??= new Array(n).fill(0);
        s.values.forEach((v, i) => (stacks[s.stack!][i] += v));
      }
    }
    const all = [...series.flatMap((s) => (s.stack ? [] : s.values)), ...Object.values(stacks).flat()];
    if (target) all.push(target.value);
    let lo = yMin ?? Math.min(...all);
    let hi = yMax ?? Math.max(...all);
    if (yMin === undefined) lo = lo - (hi - lo) * 0.15;
    if (yMax === undefined) hi = hi + (hi - lo) * 0.08;
    if (series.some((s) => s.kind === 'bar') && yMin === undefined) lo = Math.min(0, lo);
    return { lo, hi, stacks };
  }, [series, target, yMin, yMax, n]);

  const x = (i: number) => PAD.left + (innerW * (i + 0.5)) / n;
  const y = (v: number) => PAD.top + innerH - ((v - lo) / (hi - lo || 1)) * innerH;
  const band = innerW / n;
  const ticks = niceTicks(lo, hi);

  const bars = series.filter((s) => s.kind === 'bar');
  const unstackedBars = bars.filter((s) => !s.stack);
  const barGroups = unstackedBars.length + Object.keys(stacks).length;
  const barW = Math.min(14, (band * 0.7) / Math.max(barGroups, 1));
  const active = hover ?? selected;

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${height}`} role="img" onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="grid" />
            <text x={PAD.left - 8} y={y(t)} className="axis" textAnchor="end" dominantBaseline="middle">
              {format(t)}
            </text>
          </g>
        ))}
        {labels.map((l, i) =>
          i % 3 === (n - 1) % 3 ? (
            <text key={l} x={x(i)} y={height - 8} className="axis" textAnchor="middle">
              {l}
            </text>
          ) : null
        )}

        <rect x={x(selected) - band / 2} y={PAD.top} width={band} height={innerH} className="sel-band" />

        {(() => {
          let group = 0;
          const nodes: ReactElement[] = [];
          const offsets = (g: number) => (g - (barGroups - 1) / 2) * barW;
          for (const s of unstackedBars) {
            const g = group++;
            s.values.forEach((v, i) =>
              nodes.push(
                <rect key={`${s.name}-${i}`} x={x(i) + offsets(g) - barW / 2 + 1} y={y(Math.max(v, 0))} width={barW - 2}
                  height={Math.abs(y(0) - y(v))} rx={2} fill={s.color} opacity={i === active ? 1 : 0.78} />
              )
            );
          }
          for (const key of Object.keys(stacks)) {
            const g = group++;
            const base = new Array(n).fill(0);
            for (const s of bars.filter((b) => b.stack === key)) {
              s.values.forEach((v, i) => {
                const y0 = y(base[i]);
                const y1 = y(base[i] + v);
                nodes.push(
                  <rect key={`${s.name}-${i}`} x={x(i) + offsets(g) - barW / 2 + 1} y={y1} width={barW - 2}
                    height={Math.max(0, y0 - y1)} fill={s.color} opacity={i === active ? 1 : 0.8} />
                );
                base[i] += v;
              });
            }
          }
          return nodes;
        })()}

        {target && (
          <g>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(target.value)} y2={y(target.value)} className="target" />
            <text x={W - PAD.right} y={y(target.value) - 4} className="target-label" textAnchor="end">
              {target.label}
            </text>
          </g>
        )}

        {series
          .filter((s) => s.kind !== 'bar')
          .map((s) => {
            const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ');
            return (
              <g key={s.name}>
                {s.kind === 'area' && (
                  <path d={`${d} L${x(n - 1)},${y(lo)} L${x(0)},${y(lo)} Z`} fill={s.color} opacity={0.1} />
                )}
                <path d={d} fill="none" stroke={s.color} strokeWidth={2.2} strokeDasharray={s.dashed ? '5 4' : undefined}
                  strokeLinejoin="round" strokeLinecap="round" />
                <circle cx={x(active)} cy={y(s.values[active])} r={4} fill="#fff" stroke={s.color} strokeWidth={2} />
              </g>
            );
          })}

        {labels.map((l, i) => (
          <rect key={`hit-${l}`} x={x(i) - band / 2} y={PAD.top} width={band} height={innerH} fill="transparent"
            style={{ cursor: 'pointer' }} onMouseEnter={() => setHover(i)} onClick={() => onSelect(i)} />
        ))}
      </svg>
      <div className="chart-foot">
        <span className="chart-week">{labels[active]}</span>
        {series.map((s) => (
          <span key={s.name} className="legend">
            <i style={{ background: s.color }} className={s.dashed ? 'dashed' : ''} />
            {s.name} <b>{format(s.values[active])}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

export function Sparkline({ values, color, selected }: { values: number[]; color: string; selected: number }) {
  const w = 120;
  const h = 32;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const x = (i: number) => (i / (values.length - 1)) * w;
  const y = (v: number) => h - 3 - ((v - lo) / (hi - lo || 1)) * (h - 6);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <path d={`${d} L${w},${h} L0,${h} Z`} fill={color} opacity={0.12} />
      <path d={d} fill="none" stroke={color} strokeWidth={1.6} />
      <circle cx={x(selected)} cy={y(values[selected])} r={2.6} fill={color} />
    </svg>
  );
}
