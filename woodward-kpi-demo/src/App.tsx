import { useMemo, useState } from 'react';
import { Sparkline, TrendChart } from './charts';
import {
  PLANTS,
  PRODUCT_LINES,
  RECORDS,
  TARGETS,
  WEEKS,
  aggregate,
  exceptionsFor,
  type Aggregate,
  type Severity,
} from './data';

const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;
const money = (v: number) =>
  Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : Math.abs(v) >= 1e3 ? `$${(v / 1e3).toFixed(0)}k` : `$${v.toFixed(0)}`;
const int = (v: number) => Math.round(v).toLocaleString('en-US');
const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const weekRange = (i: number) => {
  const s = WEEKS[i].start;
  const e = new Date(s.getTime() + 6 * 86400000);
  return `${dateFmt.format(s)} – ${dateFmt.format(e)}, ${e.getUTCFullYear()}`;
};

type Better = 'up' | 'down';

interface KpiDef {
  key: string;
  label: string;
  value: (a: Aggregate) => number;
  format: (v: number) => string;
  better: Better;
  deltaKind: 'pts' | 'pct' | 'abs';
  color: string;
  sub?: (a: Aggregate) => string;
  target?: number;
}

const KPIS: KpiDef[] = [
  { key: 'units', label: 'Units produced', value: (a) => a.units, format: int, better: 'up', deltaKind: 'pct', color: '#0f766e',
    sub: (a) => `${pct(a.attainment)} of plan (${int(a.planUnits)})` },
  { key: 'oee', label: 'OEE', value: (a) => a.oee, format: (v) => pct(v), better: 'up', deltaKind: 'pts', color: '#2563eb', target: TARGETS.oee,
    sub: (a) => `A ${pct(a.availability, 0)} · P ${pct(a.performance, 0)} · Q ${pct(a.quality, 0)}` },
  { key: 'fpy', label: 'First-pass yield', value: (a) => a.firstPassYield, format: (v) => pct(v), better: 'up', deltaKind: 'pts', color: '#7c3aed',
    target: TARGETS.firstPassYield, sub: () => `Target ≥ ${pct(TARGETS.firstPassYield, 0)}` },
  { key: 'copq', label: 'Scrap + rework cost', value: (a) => a.copq, format: money, better: 'down', deltaKind: 'pct', color: '#ea580c',
    sub: (a) => `Scrap ${money(a.scrapCost)} · Rework ${money(a.reworkCost)}` },
  { key: 'otd', label: 'On-time delivery', value: (a) => a.otd, format: (v) => pct(v), better: 'up', deltaKind: 'pts', color: '#0891b2',
    target: TARGETS.otd, sub: () => `Target ≥ ${pct(TARGETS.otd, 0)}` },
  { key: 'backlog', label: 'Backlog value', value: (a) => a.backlogValue, format: money, better: 'up', deltaKind: 'pct', color: '#475569',
    sub: () => 'Open firm orders, end of week' },
  { key: 'safety', label: 'Safety recordables', value: (a) => a.recordables, format: int, better: 'down', deltaKind: 'abs', color: '#dc2626',
    sub: (a) => `${a.nearMisses} near misses reported` },
];

function Delta({ cur, prev, def }: { cur: number; prev: number | undefined; def: KpiDef }) {
  if (prev === undefined) return <span className="delta flat">—</span>;
  const diff = cur - prev;
  let text: string;
  if (def.deltaKind === 'pts') text = `${diff >= 0 ? '+' : ''}${(diff * 100).toFixed(1)} pts`;
  else if (def.deltaKind === 'abs') text = `${diff >= 0 ? '+' : ''}${diff}`;
  else text = prev ? `${diff >= 0 ? '+' : ''}${((diff / prev) * 100).toFixed(1)}%` : '—';
  const flat = Math.abs(diff) < (def.deltaKind === 'pts' ? 0.0005 : def.deltaKind === 'abs' ? 0.5 : Math.abs(prev) * 0.001);
  const good = def.better === 'up' ? diff > 0 : diff < 0;
  return (
    <span className={`delta ${flat ? 'flat' : good ? 'good' : 'bad'}`} title="vs. previous week">
      {flat ? '■' : diff > 0 ? '▲' : '▼'} {text}
    </span>
  );
}

const SEVERITY_LABEL: { [k in Severity]: string } = { critical: 'Critical', warning: 'Warning', info: 'Watch' };

export default function App() {
  const [week, setWeek] = useState(WEEKS.length - 1);
  const [plant, setPlant] = useState('all');
  const [line, setLine] = useState('all');
  const [sevFilter, setSevFilter] = useState<Severity | 'all'>('all');

  const availableLines = useMemo(
    () => (plant === 'all' ? PRODUCT_LINES : PRODUCT_LINES.filter((l) => PLANTS.find((p) => p.id === plant)!.lines.includes(l.id))),
    [plant]
  );

  const filtered = useMemo(
    () => RECORDS.filter((r) => (plant === 'all' || r.plant === plant) && (line === 'all' || r.line === line)),
    [plant, line]
  );

  const byWeek = useMemo(() => WEEKS.map((w) => aggregate(filtered.filter((r) => r.week === w.index))), [filtered]);
  const labels = WEEKS.map((w) => w.label);
  const cur = byWeek[week];
  const prev = week > 0 ? byWeek[week - 1] : undefined;

  const exceptions = useMemo(() => exceptionsFor(week, filtered), [week, filtered]);
  const shownExceptions = sevFilter === 'all' ? exceptions : exceptions.filter((e) => e.severity === sevFilter);
  const sevCounts = exceptions.reduce((acc, e) => ({ ...acc, [e.severity]: (acc[e.severity] ?? 0) + 1 }), {} as { [k in Severity]?: number });

  const breakdown = useMemo(() => {
    const rows = filtered.filter((r) => r.week === week);
    return rows
      .map((r) => {
        const a = aggregate([r]);
        const p = filtered.find((x) => x.week === week - 1 && x.plant === r.plant && x.line === r.line);
        return {
          key: `${r.plant}-${r.line}`,
          plant: PLANTS.find((x) => x.id === r.plant)!.name,
          line: PRODUCT_LINES.find((x) => x.id === r.line)!,
          a,
          prevUnits: p?.units,
        };
      })
      .sort((x, y) => x.plant.localeCompare(y.plant) || x.line.name.localeCompare(y.line.name));
  }, [filtered, week]);

  const daysSinceRecordable = useMemo(() => {
    for (let i = week; i >= 0; i--) if (byWeek[i].recordables > 0) return (week - i) * 7 + 3;
    return null;
  }, [byWeek, week]);

  const scopeLabel = [plant === 'all' ? 'All plants' : PLANTS.find((p) => p.id === plant)!.name,
    line === 'all' ? 'All product lines' : PRODUCT_LINES.find((l) => l.id === line)!.name].join(' · ');

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="logo">
            <svg viewBox="0 0 32 32" aria-hidden><path d="M8 23V9l16 14V9" /></svg>
          </div>
          <div>
            <div className="brand-name">Northfield Controls</div>
            <div className="brand-sub">Operations · Weekly Production KPIs</div>
          </div>
        </div>
        <div className="sample-badge" title="All figures are synthetic and generated from a fixed seed">Sample data</div>
      </header>

      <section className="filters">
        <div className="week-picker">
          <button aria-label="Previous week" disabled={week === 0} onClick={() => setWeek((w) => w - 1)}>‹</button>
          <select value={week} onChange={(e) => setWeek(Number(e.target.value))} aria-label="Week">
            {WEEKS.map((w) => (
              <option key={w.index} value={w.index}>
                {w.label} · {weekRange(w.index)}
              </option>
            ))}
          </select>
          <button aria-label="Next week" disabled={week === WEEKS.length - 1} onClick={() => setWeek((w) => w + 1)}>›</button>
        </div>
        <label>
          <span>Plant</span>
          <select value={plant} onChange={(e) => { setPlant(e.target.value); setLine('all'); }}>
            <option value="all">All plants</option>
            {PLANTS.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Product line</span>
          <select value={line} onChange={(e) => setLine(e.target.value)}>
            <option value="all">All product lines</option>
            {availableLines.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        </label>
        <div className="scope">
          <div className="scope-title">{scopeLabel}</div>
          <div className="scope-sub">Week {WEEKS[week].label.slice(1)} · {weekRange(week)} · deltas vs. prior week</div>
        </div>
      </section>

      <section className="kpis">
        {KPIS.map((k) => {
          const v = k.value(cur);
          const offTarget = k.target !== undefined && v < k.target;
          return (
            <article key={k.key} className={`kpi ${offTarget ? 'off' : ''}`}>
              <div className="kpi-head">
                <span>{k.label}</span>
                <Delta cur={v} prev={prev ? k.value(prev) : undefined} def={k} />
              </div>
              <div className="kpi-value">{k.format(v)}</div>
              <div className="kpi-sub">
                {k.key === 'safety' && daysSinceRecordable !== null && v === 0
                  ? `${daysSinceRecordable}+ days since last recordable`
                  : k.sub?.(cur)}
              </div>
              <Sparkline values={byWeek.map(k.value)} color={k.color} selected={week} />
            </article>
          );
        })}
      </section>

      <section className="grid">
        <div className="card">
          <div className="card-head"><h3>Units produced vs. plan</h3><span>Weekly output, all selected lines</span></div>
          <TrendChart labels={labels} selected={week} onSelect={setWeek} format={int}
            series={[
              { name: 'Produced', color: '#0f766e', kind: 'bar', values: byWeek.map((a) => a.units) },
              { name: 'Plan', color: '#94a3b8', kind: 'line', dashed: true, values: byWeek.map((a) => a.planUnits) },
            ]} />
        </div>
        <div className="card">
          <div className="card-head"><h3>OEE breakdown</h3><span>Availability × Performance × Quality</span></div>
          <TrendChart labels={labels} selected={week} onSelect={setWeek} format={(v) => pct(v, 0)}
            target={{ value: TARGETS.oee, label: `OEE target ${pct(TARGETS.oee, 0)}` }}
            series={[
              { name: 'OEE', color: '#2563eb', kind: 'area', values: byWeek.map((a) => a.oee) },
              { name: 'Availability', color: '#0891b2', values: byWeek.map((a) => a.availability) },
              { name: 'Performance', color: '#a855f7', values: byWeek.map((a) => a.performance) },
              { name: 'Quality', color: '#16a34a', values: byWeek.map((a) => a.quality) },
            ]} />
        </div>
        <div className="card">
          <div className="card-head"><h3>First-pass yield & on-time delivery</h3><span>Quality and customer service level</span></div>
          <TrendChart labels={labels} selected={week} onSelect={setWeek} format={(v) => pct(v, 0)}
            series={[
              { name: 'First-pass yield', color: '#7c3aed', values: byWeek.map((a) => a.firstPassYield) },
              { name: 'On-time delivery', color: '#0891b2', values: byWeek.map((a) => a.otd) },
            ]} />
        </div>
        <div className="card">
          <div className="card-head"><h3>Cost of poor quality</h3><span>Scrap and rework, USD</span></div>
          <TrendChart labels={labels} selected={week} onSelect={setWeek} format={money}
            series={[
              { name: 'Scrap', color: '#ea580c', kind: 'bar', stack: 'copq', values: byWeek.map((a) => a.scrapCost) },
              { name: 'Rework', color: '#fdba74', kind: 'bar', stack: 'copq', values: byWeek.map((a) => a.reworkCost) },
            ]} />
        </div>
        <div className="card">
          <div className="card-head"><h3>Backlog</h3><span>Open firm orders, end-of-week value</span></div>
          <TrendChart labels={labels} selected={week} onSelect={setWeek} format={money}
            series={[{ name: 'Backlog', color: '#475569', kind: 'area', values: byWeek.map((a) => a.backlogValue) }]} />
        </div>
        <div className="card">
          <div className="card-head"><h3>Safety</h3><span>Recordable incidents and near misses</span></div>
          <TrendChart labels={labels} selected={week} onSelect={setWeek} format={int} yMin={0}
            series={[
              { name: 'Near misses', color: '#fbbf24', kind: 'bar', values: byWeek.map((a) => a.nearMisses) },
              { name: 'Recordables', color: '#dc2626', kind: 'bar', values: byWeek.map((a) => a.recordables) },
            ]} />
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h3>Exceptions & alerts <small>{WEEKS[week].label}</small></h3>
          <div className="chips">
            {(['all', 'critical', 'warning', 'info'] as const).map((s) => (
              <button key={s} className={`chip ${s} ${sevFilter === s ? 'on' : ''}`} onClick={() => setSevFilter(s)}>
                {s === 'all' ? 'All' : SEVERITY_LABEL[s]}
                <b>{s === 'all' ? exceptions.length : sevCounts[s] ?? 0}</b>
              </button>
            ))}
          </div>
        </div>
        {shownExceptions.length === 0 ? (
          <div className="empty">No exceptions for this week and scope. All lines within thresholds.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Severity</th><th>Plant</th><th>Product line</th><th>Metric</th><th className="num">Actual</th><th className="num">Target</th><th>Context</th></tr>
              </thead>
              <tbody>
                {shownExceptions.map((e) => (
                  <tr key={e.id}>
                    <td><span className={`sev ${e.severity}`}>{SEVERITY_LABEL[e.severity]}</span></td>
                    <td>{e.plant}</td>
                    <td>{e.line}</td>
                    <td>{e.metric}</td>
                    <td className="num strong">{e.value}</td>
                    <td className="num muted">{e.target}</td>
                    <td className="muted">{e.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-head"><h3>Plant × product line scorecard <small>{WEEKS[week].label}</small></h3><span>Cells shaded against target</span></div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Plant</th><th>Product line</th><th className="num">Units</th><th className="num">Plan</th><th className="num">Attainment</th>
                <th className="num">OEE</th><th className="num">FPY</th><th className="num">OTD</th><th className="num">Scrap + rework</th><th className="num">Backlog</th><th className="num">Recordables</th>
              </tr>
            </thead>
            <tbody>
              {breakdown.map(({ key, plant, line, a, prevUnits }) => (
                <tr key={key}>
                  <td>{plant}</td>
                  <td>{line.name} <span className={`seg ${line.segment.toLowerCase()}`}>{line.segment}</span></td>
                  <td className="num strong">
                    {int(a.units)}
                    {prevUnits !== undefined && (
                      <span className={`mini ${a.units >= prevUnits ? 'good' : 'bad'}`}>{a.units >= prevUnits ? '▲' : '▼'}</span>
                    )}
                  </td>
                  <td className="num muted">{int(a.planUnits)}</td>
                  <td className={`num ${tone(a.attainment, TARGETS.attainment, 0.88)}`}>{pct(a.attainment)}</td>
                  <td className={`num ${tone(a.oee, TARGETS.oee, 0.68)}`}>{pct(a.oee)}</td>
                  <td className={`num ${tone(a.firstPassYield, TARGETS.firstPassYield, 0.93)}`}>{pct(a.firstPassYield)}</td>
                  <td className={`num ${tone(a.otd, TARGETS.otd, 0.82)}`}>{pct(a.otd)}</td>
                  <td className="num">{money(a.copq)}</td>
                  <td className="num">{money(a.backlogValue)}</td>
                  <td className={`num ${a.recordables > 0 ? 'cell-bad' : ''}`}>{a.recordables}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="foot">
        Northfield Controls is a fictional company. All figures are synthetic sample data generated from a fixed seed — no real customer or
        production data.
      </footer>
    </div>
  );
}

function tone(v: number, target: number, critical: number) {
  return v >= target ? 'cell-good' : v >= critical ? 'cell-warn' : 'cell-bad';
}
