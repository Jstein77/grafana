import { useMemo, useState } from 'react';
import { HourlyChart, Heatmap, Pareto, TrendChart, oeeColor } from './charts';
import {
  DAYS,
  HANDOVER,
  PLANTS,
  SHIFTS,
  centerStatus,
  recordsFor,
  summarize,
  workOrdersFor,
  type CenterStatus,
  type ShiftId,
  type ShiftRecord,
  type Summary,
} from './data';

const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;
const int = (v: number) => Math.round(v).toLocaleString('en-US');
const dayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
const shortFmt = new Intl.DateTimeFormat('en-US', { month: 'numeric', day: 'numeric', timeZone: 'UTC' });
const SHIFT_COLORS: { [k in ShiftId]: string } = { 1: '#2dd4bf', 2: '#60a5fa', 3: '#a78bfa' };

const STATUS_CLASS: { [k in CenterStatus]: string } = {
  Running: 'ok', Down: 'bad', Starved: 'warn', Changeover: 'info', 'Quality hold': 'bad', Idle: 'idle',
};

interface KpiProps {
  label: string;
  value: string;
  sub: string;
  delta?: { text: string; good: boolean | null };
  tone?: 'ok' | 'warn' | 'bad';
}

function Kpi({ label, value, sub, delta, tone }: KpiProps) {
  return (
    <article className={`kpi ${tone ?? ''}`}>
      <div className="kpi-head">
        <span>{label}</span>
        {delta && <span className={`delta ${delta.good === null ? 'flat' : delta.good ? 'good' : 'bad'}`}>{delta.text}</span>}
      </div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-sub">{sub}</div>
    </article>
  );
}

function ptsDelta(cur: number, prev: Summary | null, pick: (s: Summary) => number, higherBetter = true) {
  if (!prev || !pick(prev)) return undefined;
  const d = (cur - pick(prev)) * 100;
  if (Math.abs(d) < 0.05) return { text: '■ 0.0 pts', good: null };
  return { text: `${d > 0 ? '▲ +' : '▼ '}${d.toFixed(1)} pts`, good: higherBetter ? d > 0 : d < 0 };
}

function relDelta(cur: number, prevVal: number | undefined, higherBetter = true) {
  if (prevVal === undefined || !prevVal) return undefined;
  const d = (cur - prevVal) / prevVal;
  if (Math.abs(d) < 0.0005) return { text: '■ 0.0%', good: null };
  return { text: `${d > 0 ? '▲ +' : '▼ '}${(d * 100).toFixed(1)}%`, good: higherBetter ? d > 0 : d < 0 };
}

export default function App() {
  const [plantId, setPlantId] = useState('krk');
  const [day, setDay] = useState(DAYS.length - 1);
  const [shift, setShift] = useState<ShiftId | 0>(0);
  const [centerId, setCenterId] = useState<string>('all');

  const plant = PLANTS.find((p) => p.id === plantId)!;
  const all = recordsFor(plantId);
  const centers = centerId === 'all' ? plant.centers : plant.centers.filter((c) => c.id === centerId);
  const inScope = (r: ShiftRecord) => (centerId === 'all' || r.center === centerId) && (shift === 0 || r.shift === shift);

  const daily = DAYS.map((_, d) => summarize(all.filter((r) => r.day === d && inScope(r)), plant.centers));
  const rows = all.filter((r) => r.day === day && inScope(r));
  const cur = daily[day];
  const prev = day > 0 ? daily[day - 1] : null;

  const breakdownMin = rows.flatMap((r) => r.downtime).filter((x) => x.reason === 'Unplanned breakdown' || x.reason === 'Test equipment fault')
    .reduce((a, x) => a + x.minutes, 0);
  const mttr = cur.failures ? breakdownMin / cur.failures : 0;
  const attendance = cur.scheduledHeadcount ? cur.headcount / cur.scheduledHeadcount : 0;

  const statuses = plant.centers.map((c) => ({ c, ...centerStatus(c, day) }));
  const running = statuses.filter((s) => s.status === 'Running').length;

  const hourSlots = (shift === 0 ? SHIFTS : SHIFTS.filter((s) => s.id === shift)).flatMap((s) =>
    Array.from({ length: 8 }, (_, h) => ({ shift: s.id, hour: (s.startHour + h) % 24, idx: h }))
  );
  const hourly = hourSlots.map((slot) => {
    const rs = rows.filter((r) => r.shift === slot.shift);
    return {
      label: String(slot.hour).padStart(2, '0'),
      value: rs.reduce((a, r) => a + r.hourly[slot.idx], 0),
      target: rs.reduce((a, r) => a + r.target / 8, 0),
      color: SHIFT_COLORS[slot.shift],
    };
  });

  const downtimePareto = Object.entries(
    rows.flatMap((r) => r.downtime).reduce<{ [k: string]: number }>((acc, x) => ({ ...acc, [x.reason]: (acc[x.reason] ?? 0) + x.minutes }), {})
  ).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);

  const weekRows = all.filter((r) => r.day > day - 7 && r.day <= day && inScope(r));
  const defectPareto = Object.entries(
    weekRows.flatMap((r) => r.defects).reduce<{ [k: string]: number }>((acc, x) => ({ ...acc, [x.code]: (acc[x.code] ?? 0) + x.count }), {})
  ).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);

  const heat = plant.centers.map((c) =>
    DAYS.map((_, d) => {
      const rs = all.filter((r) => r.day === d && r.center === c.id && (shift === 0 || r.shift === shift));
      return rs.length ? summarize(rs, plant.centers).oee : null;
    })
  );

  const workOrders = useMemo(() => workOrdersFor(plant), [plant]);
  const shownOrders = centerId === 'all' ? workOrders : workOrders.filter((w) => w.asset === centers[0].name);
  const notes = HANDOVER[plantId];

  const scopeName = centerId === 'all' ? 'All work centers' : centers[0].name;
  const shiftName = shift === 0 ? 'All shifts' : SHIFTS.find((s) => s.id === shift)!.name;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="logo">
            <svg viewBox="0 0 32 32" aria-hidden><path d="M5 17h6l3-7 4 13 3-6h6" /></svg>
          </div>
          <div>
            <div className="brand-name">Plant Pulse</div>
            <div className="brand-sub">Northfield Controls · single-plant deep dive</div>
          </div>
        </div>
        <div className="controls">
          <label>
            <span>Plant</span>
            <select value={plantId} onChange={(e) => { setPlantId(e.target.value); setCenterId('all'); }}>
              {PLANTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <div className="control" role="group" aria-label="Day">
            <span>Day</span>
            <div className="day-picker">
              <button aria-label="Previous day" disabled={day === 0} onClick={() => setDay(day - 1)}>‹</button>
              <select aria-label="Day" value={day} onChange={(e) => setDay(Number(e.target.value))}>
                {DAYS.map((d, i) => <option key={i} value={i}>{dayFmt.format(d)}</option>)}
              </select>
              <button aria-label="Next day" disabled={day === DAYS.length - 1} onClick={() => setDay(day + 1)}>›</button>
            </div>
          </div>
          <div className="control">
            <span>Shift</span>
            <div className="segmented" role="tablist" aria-label="Shift">
              {[0, 1, 2, 3].map((s) => (
                <button key={s} role="tab" aria-selected={shift === s} className={shift === s ? 'on' : ''} onClick={() => setShift(s as ShiftId | 0)}>
                  {s === 0 ? 'All' : SHIFTS[s - 1].name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
          <span className="sample-badge" title="All figures are synthetic, generated from a fixed seed">Sample data</span>
        </div>
      </header>

      <section className="banner">
        <div>
          <h1>{plant.name}</h1>
          <p>{plant.focus} · Plant manager {plant.manager}</p>
        </div>
        <div className="banner-stats">
          <div><b>{running}/{plant.centers.length}</b><span>centers running</span></div>
          <div><b>{statuses.filter((s) => s.status === 'Down' || s.status === 'Quality hold').length}</b><span>down / on hold</span></div>
          <div><b>{statuses.filter((s) => s.status === 'Starved').length}</b><span>starved</span></div>
          <div className="scope-chip">
            {scopeName} · {shiftName}
            {centerId !== 'all' && <button onClick={() => setCenterId('all')} aria-label="Clear work center filter">×</button>}
          </div>
        </div>
      </section>

      <section className="kpis">
        <Kpi label="Output" value={int(cur.output)} sub={`${pct(cur.target ? cur.output / cur.target : 0)} of target ${int(cur.target)}`}
          delta={relDelta(cur.output, prev?.output)} tone={cur.output >= cur.target ? 'ok' : cur.output >= cur.target * 0.9 ? 'warn' : 'bad'} />
        <Kpi label="OEE" value={pct(cur.oee)} sub={`A ${pct(cur.availability, 0)} · P ${pct(cur.performance, 0)} · Q ${pct(cur.quality, 0)}`}
          delta={ptsDelta(cur.oee, prev, (s) => s.oee)} tone={cur.oee >= 0.75 ? 'ok' : cur.oee >= 0.65 ? 'warn' : 'bad'} />
        <Kpi label="First-pass quality" value={pct(cur.quality)} sub={`${int(cur.output - cur.good)} defects logged`}
          delta={ptsDelta(cur.quality, prev, (s) => s.quality)} tone={cur.quality >= 0.97 ? 'ok' : cur.quality >= 0.95 ? 'warn' : 'bad'} />
        <Kpi label="Downtime" value={`${int(cur.downtimeMin)} min`} sub={`${pct(cur.plannedMin ? cur.downtimeMin / cur.plannedMin : 0)} of planned time`}
          delta={relDelta(cur.downtimeMin, prev?.downtimeMin, false)} />
        <Kpi label="Breakdowns · MTTR" value={`${cur.failures} · ${mttr ? `${int(mttr)} min` : '—'}`} sub="Unplanned + test equipment faults"
          tone={cur.failures > 3 ? 'warn' : undefined} />
        <Kpi label="Attendance" value={pct(attendance, 0)} sub={`${cur.headcount} of ${cur.scheduledHeadcount} operators scheduled`}
          tone={attendance < 0.9 ? 'warn' : undefined} />
      </section>

      <section className="row two">
        <div className="card">
          <div className="card-head"><h3>Work center status</h3><span>As of end of {dayFmt.format(DAYS[day])} · click to drill in</span></div>
          <div className="status-grid">
            {statuses.map(({ c, status, note }) => {
              const s = summarize(all.filter((r) => r.day === day && r.center === c.id && (shift === 0 || r.shift === shift)), plant.centers);
              return (
                <button key={c.id} className={`status-card ${centerId === c.id ? 'on' : ''}`} onClick={() => setCenterId(centerId === c.id ? 'all' : c.id)}>
                  <div className="status-top">
                    <span className={`pill ${STATUS_CLASS[status]}`}>{status}</span>
                    <span className="oee-dot" style={{ background: oeeColor(s.output ? s.oee : null) }}>{s.output ? Math.round(s.oee * 100) : '–'}</span>
                  </div>
                  <div className="status-name">{c.name}</div>
                  <div className="status-area">{c.area}</div>
                  <div className="status-bar"><span style={{ width: `${Math.min(100, s.target ? (s.output / s.target) * 100 : 0)}%` }} /></div>
                  <div className="status-meta">{int(s.output)} / {int(s.target)} units · {c.shifts.length} shifts</div>
                  <div className="status-note">{note}</div>
                </button>
              );
            })}
          </div>
        </div>
        <div className="card">
          <div className="card-head">
            <h3>Hourly output · {dayFmt.format(DAYS[day])}</h3>
            <span className="legend-row">
              {SHIFTS.map((s) => <span key={s.id}><i style={{ background: SHIFT_COLORS[s.id] }} />{s.name} {s.hours}</span>)}
            </span>
          </div>
          <HourlyChart hours={hourly.map((h) => h.label)} values={hourly.map((h) => h.value)} colors={hourly.map((h) => h.color)} target={hourly.map((h) => h.target)} />
          <div className="card-head sub"><h3>14-day output vs. target</h3><span>Click a day to select it</span></div>
          <TrendChart labels={DAYS.map((d) => shortFmt.format(d))} bars={daily.map((s) => s.output)} target={daily.map((s) => s.target)}
            line={daily.map((s) => s.oee)} selected={day} onSelect={setDay} />
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h3>OEE heatmap by work center</h3>
          <span className="legend-row">
            <span><i style={{ background: '#0f766e' }} />≥ 80%</span>
            <span><i style={{ background: '#14b8a6' }} />72–80%</span>
            <span><i style={{ background: '#d97706' }} />62–72%</span>
            <span><i style={{ background: '#dc2626' }} />&lt; 62%</span>
            <span><i style={{ background: '#1e293b', outline: '1px solid #334155' }} />Not scheduled</span>
          </span>
        </div>
        <Heatmap rows={plant.centers.map((c) => c.name)} cols={DAYS.map((d) => shortFmt.format(d))} values={heat} selectedCol={day} onSelect={setDay} />
      </section>

      <section className="row two">
        <div className="card">
          <div className="card-head"><h3>Downtime Pareto</h3><span>{dayFmt.format(DAYS[day])} · {scopeName}</span></div>
          <Pareto items={downtimePareto} color="#f59e0b" unit="min" />
        </div>
        <div className="card">
          <div className="card-head"><h3>Defect Pareto</h3><span>Trailing 7 days · {scopeName}</span></div>
          <Pareto items={defectPareto} color="#f87171" unit="pcs" />
        </div>
      </section>

      <section className="row two">
        <div className="card">
          <div className="card-head"><h3>Maintenance work orders</h3><span>{shownOrders.length} open · {scopeName}</span></div>
          {shownOrders.length === 0 ? (
            <div className="empty">No open work orders for this work center.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>WO</th><th>Asset</th><th>Priority</th><th>Status</th><th className="num">Age</th><th>Summary</th></tr></thead>
                <tbody>
                  {shownOrders.map((w) => (
                    <tr key={w.id}>
                      <td className="mono">{w.id}</td>
                      <td>{w.asset}</td>
                      <td><span className={`prio ${w.priority}`}>{w.priority}</span></td>
                      <td><span className={`wo-status ${w.status.replace(' ', '-').toLowerCase()}`}>{w.status}</span></td>
                      <td className="num">{w.ageDays}d</td>
                      <td className="muted wrap"><span className="wo-type">{w.type}</span>{w.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-head"><h3>Shift handover log</h3><span>Latest notes</span></div>
          <ul className="notes">
            {notes.map((n) => (
              <li key={n.shift}>
                <div className="note-head"><b>{n.shift}</b><span>{n.author}</span></div>
                <p>{n.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="foot">
        Northfield Controls is a fictional company. Plants, people and figures are synthetic sample data generated from a fixed seed.
      </footer>
    </div>
  );
}
