import { useState } from 'react';

const fmtInt = (v: number) => Math.round(v).toLocaleString('en-US');

export function HourlyChart({ hours, values, colors, target }: { hours: string[]; values: number[]; colors: string[]; target: number[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 620, H = 220, L = 40, R = 10, T = 12, B = 26;
  const max = Math.max(1, ...values, ...target) * 1.12;
  const n = values.length;
  const band = (W - L - R) / n;
  const x = (i: number) => L + band * i;
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const targetPath = target.map((t, i) => `${i ? 'L' : 'M'}${x(i)},${y(t)} L${x(i) + band},${y(t)}`).join(' ');
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="grid" />
            <text x={L - 6} y={y(t)} className="axis" textAnchor="end" dominantBaseline="middle">{fmtInt(t)}</text>
          </g>
        ))}
        {values.map((v, i) => (
          <g key={i} onMouseEnter={() => setHover(i)}>
            <rect x={x(i)} y={T} width={band} height={H - T - B} fill="transparent" />
            <rect x={x(i) + band * 0.15} y={y(v)} width={band * 0.7} height={Math.max(0, y(0) - y(v))} rx={2}
              fill={colors[i]} opacity={hover === null || hover === i ? 0.95 : 0.45} />
            {i % 2 === 0 && <text x={x(i) + band / 2} y={H - 8} className="axis" textAnchor="middle">{hours[i]}</text>}
          </g>
        ))}
        <path d={targetPath} fill="none" className="target" />
      </svg>
      <div className="chart-foot">
        {hover !== null ? (
          <>
            <b>{hours[hover]}:00</b> <span>Output <b>{fmtInt(values[hover])}</b></span> <span>Target <b>{fmtInt(target[hover])}</b></span>
          </>
        ) : (
          <span>Hover a bar for the hour · dashed line = hourly target</span>
        )}
      </div>
    </div>
  );
}

export function Pareto({ items, color, unit }: { items: { label: string; value: number }[]; color: string; unit: string }) {
  const total = items.reduce((a, b) => a + b.value, 0);
  if (!total) return <div className="empty">Nothing recorded for this selection.</div>;
  let cum = 0;
  const max = items[0]?.value ?? 1;
  return (
    <div className="pareto">
      {items.map((it) => {
        cum += it.value;
        return (
          <div className="pareto-row" key={it.label}>
            <span className="pareto-label">{it.label}</span>
            <span className="pareto-track">
              <span className="pareto-bar" style={{ width: `${(it.value / max) * 100}%`, background: color }} />
            </span>
            <span className="pareto-val">{fmtInt(it.value)}<small> {unit}</small></span>
            <span className="pareto-cum">{((cum / total) * 100).toFixed(0)}%</span>
          </div>
        );
      })}
      <div className="pareto-foot">Total {fmtInt(total)} {unit} · right column = cumulative share</div>
    </div>
  );
}

export function oeeColor(v: number | null) {
  if (v === null) return '#1e293b';
  if (v >= 0.8) return '#0f766e';
  if (v >= 0.72) return '#14b8a6';
  if (v >= 0.62) return '#d97706';
  return '#dc2626';
}

export function Heatmap({ rows, cols, values, selectedCol, onSelect }: {
  rows: string[]; cols: string[]; values: (number | null)[][]; selectedCol: number; onSelect: (c: number) => void;
}) {
  return (
    <div className="heatmap" style={{ gridTemplateColumns: `minmax(150px, 1.4fr) repeat(${cols.length}, minmax(0, 1fr))` }}>
      <span />
      {cols.map((c, j) => (
        <span key={c} className={`hm-col ${j === selectedCol ? 'sel' : ''}`}>{c}</span>
      ))}
      {rows.map((r, i) => (
        <div className="hm-row" key={r} style={{ display: 'contents' }}>
          <span className="hm-label">{r}</span>
          {values[i].map((v, j) => (
            <button key={j} className={`hm-cell ${j === selectedCol ? 'sel' : ''}`} style={{ background: oeeColor(v) }}
              title={`${r} · ${cols[j]} · ${v === null ? 'not scheduled' : `OEE ${(v * 100).toFixed(1)}%`}`} onClick={() => onSelect(j)}>
              {v === null ? '' : Math.round(v * 100)}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

export function TrendChart({ labels, bars, target, line, selected, onSelect }: {
  labels: string[]; bars: number[]; target: number[]; line: number[]; selected: number; onSelect: (i: number) => void;
}) {
  const W = 620, H = 220, L = 44, R = 40, T = 12, B = 26;
  const max = Math.max(1, ...bars, ...target) * 1.1;
  const n = bars.length;
  const band = (W - L - R) / n;
  const cx = (i: number) => L + band * (i + 0.5);
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const y2 = (v: number) => T + (H - T - B) * (1 - (v - 0.4) / 0.6);
  const linePath = line.map((v, i) => `${i ? 'L' : 'M'}${cx(i)},${y2(v)}`).join(' ');
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`}>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={L} x2={W - R} y1={y(f * max)} y2={y(f * max)} className="grid" />
            <text x={L - 6} y={y(f * max)} className="axis" textAnchor="end" dominantBaseline="middle">{fmtInt(f * max)}</text>
          </g>
        ))}
        {[0.4, 0.7, 1].map((v) => (
          <text key={v} x={W - R + 6} y={y2(v)} className="axis" dominantBaseline="middle">{Math.round(v * 100)}%</text>
        ))}
        <rect x={cx(selected) - band / 2} y={T} width={band} height={H - T - B} className="sel-band" />
        {bars.map((v, i) => (
          <g key={i} onClick={() => onSelect(i)} style={{ cursor: 'pointer' }}>
            <rect x={cx(i) - band / 2} y={T} width={band} height={H - T - B} fill="transparent" />
            <rect x={cx(i) - band * 0.3} y={y(v)} width={band * 0.6} height={Math.max(0, y(0) - y(v))} rx={2}
              fill={v >= target[i] ? '#14b8a6' : '#f59e0b'} opacity={i === selected ? 1 : 0.7} />
            <line x1={cx(i) - band * 0.38} x2={cx(i) + band * 0.38} y1={y(target[i])} y2={y(target[i])} className="target-tick" />
            {i % 2 === (n - 1) % 2 && <text x={cx(i)} y={H - 8} className="axis" textAnchor="middle">{labels[i]}</text>}
          </g>
        ))}
        <path d={linePath} fill="none" stroke="#a78bfa" strokeWidth={2.2} strokeLinejoin="round" pointerEvents="none" />
        {line.map((v, i) => (
          <circle key={i} cx={cx(i)} cy={y2(v)} r={i === selected ? 4.5 : 2.5} fill={i === selected ? '#fff' : '#a78bfa'} stroke="#a78bfa" strokeWidth={2} pointerEvents="none" />
        ))}
      </svg>
      <div className="chart-foot legend-row">
        <span><i style={{ background: '#14b8a6' }} />Output ≥ target</span>
        <span><i style={{ background: '#f59e0b' }} />Output &lt; target</span>
        <span><i className="tick" />Daily target</span>
        <span><i style={{ background: '#a78bfa' }} />OEE (right axis)</span>
      </div>
    </div>
  );
}
