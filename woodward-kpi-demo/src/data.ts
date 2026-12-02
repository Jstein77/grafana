// All data in this file is synthetic and generated from a fixed seed.

export interface Plant {
  id: string;
  name: string;
  region: string;
  lines: string[];
}

export interface ProductLine {
  id: string;
  name: string;
  segment: 'Aerospace' | 'Industrial';
  unitValue: number;
  baseWeeklyUnits: number;
}

export interface Week {
  index: number;
  label: string;
  start: Date;
}

export interface Record {
  week: number;
  plant: string;
  line: string;
  planUnits: number;
  units: number;
  availability: number;
  performance: number;
  quality: number;
  firstPassYield: number;
  scrapCost: number;
  reworkCost: number;
  ordersDue: number;
  ordersOnTime: number;
  backlogValue: number;
  recordables: number;
  nearMisses: number;
}

export const PRODUCT_LINES: ProductLine[] = [
  { id: 'fmu', name: 'Fuel Metering Units', segment: 'Aerospace', unitValue: 48000, baseWeeklyUnits: 42 },
  { id: 'eha', name: 'Electro-Hydraulic Actuators', segment: 'Aerospace', unitValue: 31000, baseWeeklyUnits: 68 },
  { id: 'fadec', name: 'Engine Controls (FADEC)', segment: 'Aerospace', unitValue: 92000, baseWeeklyUnits: 18 },
  { id: 'gtv', name: 'Gas Turbine Valves', segment: 'Industrial', unitValue: 14500, baseWeeklyUnits: 120 },
  { id: 'ign', name: 'Ignition Systems', segment: 'Industrial', unitValue: 3800, baseWeeklyUnits: 340 },
];

export const PLANTS: Plant[] = [
  { id: 'rdg', name: 'Ridgeview, CO', region: 'Americas', lines: ['fmu', 'fadec', 'eha'] },
  { id: 'lkm', name: 'Lakemont, IL', region: 'Americas', lines: ['eha', 'gtv'] },
  { id: 'grf', name: 'Greenfield, SC', region: 'Americas', lines: ['fmu', 'ign'] },
  { id: 'krk', name: 'Kraków, PL', region: 'EMEA', lines: ['gtv', 'ign', 'fadec'] },
];

export const WEEK_COUNT = 26;
const LAST_WEEK_START = new Date(Date.UTC(2026, 10, 23)); // Mon 23 Nov 2026

function isoWeek(d: Date): number {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export const WEEKS: Week[] = Array.from({ length: WEEK_COUNT }, (_, i) => {
  const start = new Date(LAST_WEEK_START.getTime() - (WEEK_COUNT - 1 - i) * 7 * 86400000);
  return { index: i, start, label: `W${String(isoWeek(start)).padStart(2, '0')}` };
});

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Disruption {
  plant: string;
  line?: string;
  weeks: number[];
  availability?: number;
  performance?: number;
  quality?: number;
  otd?: number;
  recordables?: number;
  note: string;
}

// Scripted operational events so the dashboard has a story to tell.
export const DISRUPTIONS: Disruption[] = [
  { plant: 'lkm', line: 'eha', weeks: [19, 20], availability: -0.17, otd: -0.14, note: 'Hydraulic test stand #3 down — spindle bearing failure' },
  { plant: 'krk', line: 'gtv', weeks: [22, 23, 24, 25], performance: -0.12, otd: -0.2, note: 'Supplier casting shortage (valve bodies) — partial kits' },
  { plant: 'grf', line: 'fmu', weeks: [24, 25], quality: -0.06, note: 'Bore finish non-conformance — containment & 100% inspection' },
  { plant: 'rdg', line: 'fadec', weeks: [11, 12], performance: -0.09, note: 'Firmware revision change — new ATP test sequence ramp' },
  { plant: 'grf', line: 'ign', weeks: [25], recordables: 1, note: 'Recordable hand laceration at crimp cell' },
  { plant: 'lkm', line: 'gtv', weeks: [8], recordables: 1, note: 'Recordable strain injury during fixture changeover' },
  { plant: 'krk', line: 'ign', weeks: [15], recordables: 1, note: 'Recordable eye irritation — coolant splash' },
];

function generate(): Record[] {
  const rand = mulberry32(20261123);
  const noise = (amp: number) => (rand() - 0.5) * 2 * amp;
  const out: Record[] = [];
  const backlog: { [key: string]: number } = {};

  for (const week of WEEKS) {
    const w = week.index;
    // Aerospace demand ramps through the half; mid-year holiday dip around W27–W28.
    const ramp = 1 + w * 0.006;
    const holiday = w === 6 || w === 7 ? 0.82 : 1;

    for (const plant of PLANTS) {
      for (const lineId of plant.lines) {
        const line = PRODUCT_LINES.find((l) => l.id === lineId)!;
        const key = `${plant.id}:${lineId}`;
        const share = plant.lines.length > 2 ? 0.85 : 1.1;
        const plan = Math.round(line.baseWeeklyUnits * share * ramp * holiday * (1 + noise(0.04)));

        const events = DISRUPTIONS.filter((d) => d.plant === plant.id && (!d.line || d.line === lineId) && d.weeks.includes(w));
        const sum = (k: 'availability' | 'performance' | 'quality' | 'otd' | 'recordables') =>
          events.reduce((acc, e) => acc + (e[k] ?? 0), 0);

        const plantBias = plant.id === 'krk' ? -0.015 : plant.id === 'rdg' ? 0.012 : 0;
        const learning = w * 0.0009;
        const availability = clamp(0.89 + plantBias + learning + noise(0.025) + sum('availability'), 0.55, 0.98);
        const performance = clamp(0.9 + plantBias + noise(0.03) + sum('performance'), 0.6, 0.99);
        const quality = clamp(0.975 + learning * 0.5 + noise(0.012) + sum('quality'), 0.85, 0.998);
        const oee = availability * performance * quality;

        const units = Math.max(0, Math.round(plan * (oee / 0.78) * (1 + noise(0.03))));
        const fpy = clamp(quality - 0.012 + noise(0.01), 0.8, 0.995);
        const defects = units * (1 - quality);
        const scrapCost = Math.round(defects * line.unitValue * 0.18 * (0.8 + rand() * 0.4));
        const reworkCost = Math.round(units * (1 - fpy) * line.unitValue * 0.06 * (0.8 + rand() * 0.4));

        const ordersDue = Math.max(4, Math.round(plan / (line.unitValue > 40000 ? 3 : 8) + noise(2)));
        const otdRate = clamp(0.94 + (units / Math.max(plan, 1) - 1) * 0.5 + noise(0.03) + sum('otd'), 0.55, 1);
        const ordersOnTime = Math.round(ordersDue * otdRate);

        const intake = plan * (1.04 + noise(0.06)) * line.unitValue;
        const prev = backlog[key] ?? plan * line.unitValue * (lineId === 'fadec' ? 22 : 14);
        backlog[key] = Math.max(0, prev + intake - units * line.unitValue);

        const recordables = sum('recordables');
        const nearMisses = Math.floor(rand() * 3.2) + (recordables > 0 ? 1 : 0);

        out.push({
          week: w,
          plant: plant.id,
          line: lineId,
          planUnits: plan,
          units,
          availability,
          performance,
          quality,
          firstPassYield: fpy,
          scrapCost,
          reworkCost,
          ordersDue,
          ordersOnTime,
          backlogValue: Math.round(backlog[key]),
          recordables,
          nearMisses,
        });
      }
    }
  }
  return out;
}

export const RECORDS = generate();

export interface Aggregate {
  planUnits: number;
  units: number;
  attainment: number;
  availability: number;
  performance: number;
  quality: number;
  oee: number;
  firstPassYield: number;
  scrapCost: number;
  reworkCost: number;
  copq: number;
  otd: number;
  backlogValue: number;
  recordables: number;
  nearMisses: number;
}

export function aggregate(rows: Record[]): Aggregate {
  let plan = 0, units = 0, a = 0, p = 0, q = 0, fpy = 0, scrap = 0, rework = 0, due = 0, onTime = 0, backlog = 0, rec = 0, nm = 0;
  for (const r of rows) {
    plan += r.planUnits;
    units += r.units;
    // Weight OEE components by planned volume as a proxy for scheduled time.
    a += r.availability * r.planUnits;
    p += r.performance * r.planUnits;
    q += r.quality * r.planUnits;
    fpy += r.firstPassYield * r.units;
    scrap += r.scrapCost;
    rework += r.reworkCost;
    due += r.ordersDue;
    onTime += r.ordersOnTime;
    backlog += r.backlogValue;
    rec += r.recordables;
    nm += r.nearMisses;
  }
  const availability = plan ? a / plan : 0;
  const performance = plan ? p / plan : 0;
  const quality = plan ? q / plan : 0;
  return {
    planUnits: plan,
    units,
    attainment: plan ? units / plan : 0,
    availability,
    performance,
    quality,
    oee: availability * performance * quality,
    firstPassYield: units ? fpy / units : 0,
    scrapCost: scrap,
    reworkCost: rework,
    copq: scrap + rework,
    otd: due ? onTime / due : 0,
    backlogValue: backlog,
    recordables: rec,
    nearMisses: nm,
  };
}

export const TARGETS = {
  attainment: 0.95,
  oee: 0.75,
  firstPassYield: 0.95,
  otd: 0.92,
};

export type Severity = 'critical' | 'warning' | 'info';

export interface Exception {
  id: string;
  severity: Severity;
  plant: string;
  line: string;
  metric: string;
  value: string;
  target: string;
  note: string;
}

const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;

export function exceptionsFor(week: number, rows: Record[]): Exception[] {
  const out: Exception[] = [];
  for (const r of rows) {
    if (r.week !== week) continue;
    const plant = PLANTS.find((p) => p.id === r.plant)!.name;
    const line = PRODUCT_LINES.find((l) => l.id === r.line)!.name;
    const event = DISRUPTIONS.find((d) => d.plant === r.plant && d.line === r.line && d.weeks.includes(week));
    const note = event?.note ?? '';
    const base = { plant, line };
    const add = (metric: string, severity: Severity, value: string, target: string, fallback: string) =>
      out.push({ ...base, id: `${r.plant}-${r.line}-${metric}`, metric, severity, value, target, note: note || fallback });

    const oee = r.availability * r.performance * r.quality;
    const attainment = r.units / r.planUnits;
    const otd = r.ordersOnTime / r.ordersDue;

    if (r.recordables > 0) add('Safety', 'critical', `${r.recordables} recordable`, '0', 'Recordable incident under investigation');
    if (oee < 0.65) add('OEE', 'critical', pct(oee), `≥ ${pct(TARGETS.oee, 0)}`, 'OEE well below target');
    else if (oee < 0.72) add('OEE', 'warning', pct(oee), `≥ ${pct(TARGETS.oee, 0)}`, 'Minor stops & speed loss above normal');
    if (attainment < 0.85) add('Plan attainment', 'critical', pct(attainment), `≥ ${pct(TARGETS.attainment, 0)}`, 'Output significantly behind plan');
    else if (attainment < 0.92) add('Plan attainment', 'warning', pct(attainment), `≥ ${pct(TARGETS.attainment, 0)}`, 'Output behind plan');
    if (r.firstPassYield < 0.93) add('First-pass yield', 'critical', pct(r.firstPassYield), `≥ ${pct(TARGETS.firstPassYield, 0)}`, 'Yield loss at final test');
    else if (r.firstPassYield < 0.95) add('First-pass yield', 'warning', pct(r.firstPassYield), `≥ ${pct(TARGETS.firstPassYield, 0)}`, 'Yield trending below target');
    if (otd < 0.8) add('On-time delivery', 'critical', pct(otd), `≥ ${pct(TARGETS.otd, 0)}`, 'Customer shipments at risk');
    else if (otd < 0.88) add('On-time delivery', 'warning', pct(otd), `≥ ${pct(TARGETS.otd, 0)}`, 'Late shipments above tolerance');
    if (r.scrapCost > 60000) add('Scrap cost', r.scrapCost > 120000 ? 'critical' : 'warning', `$${(r.scrapCost / 1000).toFixed(0)}k`, '≤ $60k', 'Elevated scrap');
    if (r.nearMisses >= 3 && r.recordables === 0) add('Near misses', 'info', `${r.nearMisses}`, '< 3', 'Near-miss cluster — review at safety huddle');
  }
  const order: { [k in Severity]: number } = { critical: 0, warning: 1, info: 2 };
  return out.sort((x, y) => order[x.severity] - order[y.severity] || x.plant.localeCompare(y.plant));
}
