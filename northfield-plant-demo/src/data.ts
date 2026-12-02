// All data in this file is synthetic and generated from a fixed seed.

export type ShiftId = 1 | 2 | 3;

export const SHIFTS: { id: ShiftId; name: string; hours: string; startHour: number }[] = [
  { id: 1, name: '1st shift', hours: '06:00–14:00', startHour: 6 },
  { id: 2, name: '2nd shift', hours: '14:00–22:00', startHour: 14 },
  { id: 3, name: '3rd shift', hours: '22:00–06:00', startHour: 22 },
];

export interface WorkCenter {
  id: string;
  name: string;
  area: string;
  idealCycleMin: number;
  shifts: ShiftId[];
  crew: number;
}

export interface Plant {
  id: string;
  name: string;
  region: string;
  manager: string;
  focus: string;
  centers: WorkCenter[];
}

const wc = (id: string, name: string, area: string, idealCycleMin: number, shifts: ShiftId[], crew: number): WorkCenter => ({
  id, name, area, idealCycleMin, shifts, crew,
});

export const PLANTS: Plant[] = [
  {
    id: 'krk', name: 'Kraków, PL', region: 'EMEA', manager: 'A. Nowak (fictional)', focus: 'Gas turbine valves · Ignition · FADEC',
    centers: [
      wc('krk-m1', 'Valve Body Machining 1', 'Gas Turbine Valves', 18, [1, 2, 3], 3),
      wc('krk-m2', 'Valve Body Machining 2', 'Gas Turbine Valves', 18, [1, 2], 3),
      wc('krk-va', 'Valve Assembly', 'Gas Turbine Valves', 22, [1, 2], 5),
      wc('krk-ft', 'Flow Test Bench', 'Gas Turbine Valves', 26, [1, 2], 2),
      wc('krk-cw', 'Coil Winding', 'Ignition Systems', 3.2, [1, 2, 3], 2),
      wc('krk-ia', 'Exciter Final Assembly', 'Ignition Systems', 4.5, [1, 2], 6),
      wc('krk-fb', 'FADEC Board Test', 'Engine Controls', 55, [1, 2], 2),
      wc('krk-at', 'FADEC ATP Cell', 'Engine Controls', 140, [1], 2),
    ],
  },
  {
    id: 'grf', name: 'Greenfield, SC', region: 'Americas', manager: 'D. Ellison (fictional)', focus: 'Fuel metering units · Ignition',
    centers: [
      wc('grf-hm', 'FMU Housing Machining', 'Fuel Metering Units', 75, [1, 2, 3], 3),
      wc('grf-hn', 'Bore Honing', 'Fuel Metering Units', 40, [1, 2], 2),
      wc('grf-fa', 'FMU Assembly', 'Fuel Metering Units', 95, [1, 2], 6),
      wc('grf-ht', 'FMU Hydraulic Test', 'Fuel Metering Units', 110, [1, 2], 2),
      wc('grf-cr', 'Lead Crimp Cell', 'Ignition Systems', 2.4, [1, 2, 3], 3),
      wc('grf-ex', 'Exciter Assembly', 'Ignition Systems', 4.2, [1, 2], 6),
      wc('grf-pt', 'Ignition Pulse Test', 'Ignition Systems', 3.1, [1, 2], 2),
    ],
  },
  {
    id: 'lkm', name: 'Lakemont, IL', region: 'Americas', manager: 'R. Okafor (fictional)', focus: 'Electro-hydraulic actuators · Valves',
    centers: [
      wc('lkm-pm', 'Piston Machining', 'Actuators', 28, [1, 2, 3], 3),
      wc('lkm-sv', 'Servo Valve Assembly', 'Actuators', 45, [1, 2], 5),
      wc('lkm-ts', 'Hydraulic Test Stand 3', 'Actuators', 60, [1, 2], 2),
      wc('lkm-vm', 'Valve Machining', 'Gas Turbine Valves', 20, [1, 2, 3], 3),
      wc('lkm-va', 'Valve Assembly & Test', 'Gas Turbine Valves', 30, [1, 2], 4),
    ],
  },
  {
    id: 'rdg', name: 'Ridgeview, CO', region: 'Americas', manager: 'M. Castillo (fictional)', focus: 'FMU · FADEC · Actuators',
    centers: [
      wc('rdg-sm', 'SMT Line', 'Engine Controls', 38, [1, 2], 3),
      wc('rdg-cc', 'Conformal Coat & Cure', 'Engine Controls', 30, [1, 2], 2),
      wc('rdg-at', 'FADEC ATP Cell', 'Engine Controls', 150, [1, 2], 2),
      wc('rdg-fm', 'FMU Precision Machining', 'Fuel Metering Units', 80, [1, 2, 3], 3),
      wc('rdg-fa', 'FMU Assembly & Test', 'Fuel Metering Units', 120, [1, 2], 5),
      wc('rdg-ea', 'Actuator Assembly', 'Actuators', 50, [1, 2], 4),
    ],
  },
];

export const DOWNTIME_REASONS = [
  'Unplanned breakdown',
  'Changeover / setup',
  'Material shortage',
  'Quality hold',
  'Minor stops',
  'Tooling change',
  'Test equipment fault',
  'Waiting on operator',
] as const;
export type DowntimeReason = (typeof DOWNTIME_REASONS)[number];

export const DEFECT_CODES = [
  'Dimensional out of tolerance',
  'Surface finish',
  'Leak at test',
  'Electrical test fail',
  'Missing / wrong part',
  'Torque out of spec',
  'Cosmetic damage',
  'Documentation error',
] as const;
export type DefectCode = (typeof DEFECT_CODES)[number];

export const DAY_COUNT = 14;
const LAST_DAY = Date.UTC(2026, 11, 1);
export const DAYS = Array.from({ length: DAY_COUNT }, (_, i) => new Date(LAST_DAY - (DAY_COUNT - 1 - i) * 86400000));

export interface ShiftRecord {
  day: number;
  shift: ShiftId;
  center: string;
  plannedMin: number;
  downtime: { reason: DowntimeReason; minutes: number }[];
  target: number;
  output: number;
  good: number;
  defects: { code: DefectCode; count: number }[];
  hourly: number[];
  headcount: number;
  scheduledHeadcount: number;
}

interface Story {
  center: string;
  days: number[];
  reason: DowntimeReason;
  minutes: [number, number];
  defect?: DefectCode;
  defectRate?: number;
  status: CenterStatus;
  note: string;
}

export type CenterStatus = 'Running' | 'Down' | 'Starved' | 'Changeover' | 'Quality hold' | 'Idle';

// Scripted events so each plant has something worth drilling into.
const STORIES: Story[] = [
  { center: 'krk-m1', days: [6, 7, 8, 9, 10, 11, 12, 13], reason: 'Material shortage', minutes: [90, 200], status: 'Starved',
    note: 'Valve body castings short from supplier — running partial kits' },
  { center: 'krk-m2', days: [8, 9, 10, 11, 12, 13], reason: 'Material shortage', minutes: [120, 260], status: 'Starved',
    note: 'Valve body castings short from supplier — running partial kits' },
  { center: 'krk-fb', days: [12, 13], reason: 'Test equipment fault', minutes: [60, 140], status: 'Down',
    note: 'Boundary-scan fixture intermittent — vendor tech on site' },
  { center: 'grf-hn', days: [9, 10, 11, 12, 13], reason: 'Quality hold', minutes: [60, 150], defect: 'Surface finish', defectRate: 0.07,
    status: 'Quality hold', note: 'Bore finish non-conformance — 100% inspection in place' },
  { center: 'grf-cr', days: [13], reason: 'Unplanned breakdown', minutes: [40, 90], status: 'Running',
    note: 'Crimp press guard interlock repaired after injury investigation' },
  { center: 'lkm-ts', days: [3, 4, 5], reason: 'Unplanned breakdown', minutes: [180, 320], defect: 'Leak at test', defectRate: 0.03,
    status: 'Running', note: 'Test stand 3 spindle bearing replaced; back to rate' },
  { center: 'lkm-pm', days: [12, 13], reason: 'Tooling change', minutes: [50, 110], status: 'Changeover',
    note: 'New piston rev — first-article tooling qualification' },
  { center: 'rdg-at', days: [10, 11, 12, 13], reason: 'Minor stops', minutes: [40, 90], defect: 'Electrical test fail', defectRate: 0.05,
    status: 'Running', note: 'New ATP sequence for firmware rev — retest loops' },
];

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedOf(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

const ROUTINE_REASONS: DowntimeReason[] = ['Changeover / setup', 'Minor stops', 'Minor stops', 'Tooling change', 'Waiting on operator', 'Unplanned breakdown', 'Test equipment fault'];
const DEFECT_MIX: DefectCode[] = ['Dimensional out of tolerance', 'Surface finish', 'Leak at test', 'Electrical test fail', 'Missing / wrong part', 'Torque out of spec', 'Cosmetic damage', 'Documentation error'];

function generatePlant(plant: Plant): ShiftRecord[] {
  const rand = mulberry32(seedOf(plant.id));
  const out: ShiftRecord[] = [];
  for (let d = 0; d < DAY_COUNT; d++) {
    const weekend = [0, 6].includes(DAYS[d].getUTCDay());
    for (const c of plant.centers) {
      for (const s of c.shifts) {
        if (weekend && s !== 1) continue;
        const plannedMin = 450;
        const downtime: ShiftRecord['downtime'] = [];
        const events = Math.floor(rand() * 3);
        for (let e = 0; e < events; e++) {
          downtime.push({ reason: ROUTINE_REASONS[Math.floor(rand() * ROUTINE_REASONS.length)], minutes: Math.round(8 + rand() * 32) });
        }
        const story = STORIES.find((st) => st.center === c.id && st.days.includes(d));
        if (story) downtime.push({ reason: story.reason, minutes: Math.round((story.minutes[0] + rand() * (story.minutes[1] - story.minutes[0])) / (s === 3 ? 2 : 1)) });
        const dtMin = Math.min(plannedMin - 30, downtime.reduce((a, x) => a + x.minutes, 0));
        const runMin = plannedMin - dtMin;
        const perf = 0.86 + rand() * 0.1 - (s === 3 ? 0.03 : 0);
        const output = Math.max(0, Math.round((runMin / c.idealCycleMin) * perf));
        const target = Math.round((plannedMin / c.idealCycleMin) * 0.8);

        const baseRate = 0.012 + rand() * 0.02;
        const rate = baseRate + (story?.defectRate ?? 0);
        const totalDefects = Math.round(output * rate + (rand() < output * rate - Math.floor(output * rate) ? 1 : 0));
        const defectMap = new Map<DefectCode, number>();
        for (let k = 0; k < totalDefects; k++) {
          const code = story?.defect && rand() < 0.65 ? story.defect : DEFECT_MIX[Math.floor(Math.pow(rand(), 1.6) * DEFECT_MIX.length)];
          defectMap.set(code, (defectMap.get(code) ?? 0) + 1);
        }

        const weights = Array.from({ length: 8 }, () => 0.6 + rand() * 0.8);
        if (downtime.length) weights[Math.floor(rand() * 8)] *= 0.25;
        weights[0] *= 0.75;
        const wsum = weights.reduce((a, b) => a + b, 0);
        const hourly = weights.map((w) => Math.round((w / wsum) * output));

        const absent = rand() < 0.25 ? 1 : 0;
        out.push({
          day: d, shift: s, center: c.id, plannedMin, downtime, target, output,
          good: Math.max(0, output - totalDefects),
          defects: [...defectMap].map(([code, count]) => ({ code, count })),
          hourly, headcount: c.crew - absent, scheduledHeadcount: c.crew,
        });
      }
    }
  }
  return out;
}

const cache = new Map<string, ShiftRecord[]>();
export function recordsFor(plantId: string): ShiftRecord[] {
  if (!cache.has(plantId)) cache.set(plantId, generatePlant(PLANTS.find((p) => p.id === plantId)!));
  return cache.get(plantId)!;
}

export interface Summary {
  plannedMin: number;
  downtimeMin: number;
  output: number;
  target: number;
  good: number;
  availability: number;
  performance: number;
  quality: number;
  oee: number;
  failures: number;
  headcount: number;
  scheduledHeadcount: number;
}

export function summarize(rows: ShiftRecord[], centers: WorkCenter[]): Summary {
  const cycle = new Map(centers.map((c) => [c.id, c.idealCycleMin]));
  let planned = 0, dt = 0, out = 0, target = 0, good = 0, idealMin = 0, failures = 0, hc = 0, shc = 0;
  for (const r of rows) {
    const d = Math.min(r.plannedMin - 30, r.downtime.reduce((a, x) => a + x.minutes, 0));
    planned += r.plannedMin;
    dt += d;
    out += r.output;
    target += r.target;
    good += r.good;
    idealMin += r.output * (cycle.get(r.center) ?? 1);
    failures += r.downtime.filter((x) => x.reason === 'Unplanned breakdown' || x.reason === 'Test equipment fault').length;
    hc += r.headcount;
    shc += r.scheduledHeadcount;
  }
  const run = planned - dt;
  const availability = planned ? run / planned : 0;
  const performance = run ? Math.min(1, idealMin / run) : 0;
  const quality = out ? good / out : 0;
  return {
    plannedMin: planned, downtimeMin: dt, output: out, target, good, availability, performance, quality,
    oee: availability * performance * quality, failures, headcount: hc, scheduledHeadcount: shc,
  };
}

export function centerStatus(center: WorkCenter, day: number): { status: CenterStatus; note: string } {
  const story = STORIES.find((s) => s.center === center.id && s.days.includes(day));
  if (story) return { status: story.status, note: story.note };
  const r = mulberry32(seedOf(center.id + day))();
  if (r < 0.12) return { status: 'Changeover', note: 'Planned changeover to next part number' };
  if (r < 0.18) return { status: 'Idle', note: 'No scheduled work this hour' };
  return { status: 'Running', note: 'Running to schedule' };
}

export interface WorkOrder {
  id: string;
  asset: string;
  type: 'Corrective' | 'Preventive' | 'Calibration' | 'Improvement';
  priority: 'P1' | 'P2' | 'P3';
  status: 'Open' | 'In progress' | 'Waiting parts' | 'Overdue';
  ageDays: number;
  summary: string;
}

const WO_TEMPLATES: Omit<WorkOrder, 'id' | 'asset' | 'ageDays'>[] = [
  { type: 'Preventive', priority: 'P3', status: 'Open', summary: 'Quarterly spindle vibration analysis' },
  { type: 'Calibration', priority: 'P2', status: 'Overdue', summary: 'Pressure transducer calibration due' },
  { type: 'Corrective', priority: 'P2', status: 'In progress', summary: 'Coolant pump seal weeping' },
  { type: 'Preventive', priority: 'P3', status: 'Open', summary: 'Replace HEPA filters on clean bench' },
  { type: 'Improvement', priority: 'P3', status: 'Open', summary: 'Add poka-yoke sensor to fixture nest' },
  { type: 'Corrective', priority: 'P2', status: 'Waiting parts', summary: 'Servo amplifier fault code E-41' },
  { type: 'Calibration', priority: 'P3', status: 'In progress', summary: 'Torque driver verification' },
];

export function workOrdersFor(plant: Plant): WorkOrder[] {
  const rand = mulberry32(seedOf(plant.id + 'wo'));
  const orders: WorkOrder[] = [];
  const storyCenters = STORIES.filter((s) => plant.centers.some((c) => c.id === s.center));
  for (const s of storyCenters) {
    const c = plant.centers.find((x) => x.id === s.center)!;
    orders.push({
      id: '', asset: c.name, ageDays: DAY_COUNT - s.days[0],
      type: s.reason === 'Material shortage' ? 'Improvement' : 'Corrective',
      priority: s.status === 'Down' || s.status === 'Quality hold' || s.status === 'Starved' ? 'P1' : 'P2',
      status: s.days.includes(DAY_COUNT - 1) ? (s.reason === 'Test equipment fault' ? 'Waiting parts' : 'In progress') : 'Open',
      summary: s.note,
    });
  }
  for (const t of WO_TEMPLATES) {
    if (rand() < 0.3) continue;
    const c = plant.centers[Math.floor(rand() * plant.centers.length)];
    orders.push({ ...t, id: '', asset: c.name, ageDays: 1 + Math.floor(rand() * 20) });
  }
  const prio = { P1: 0, P2: 1, P3: 2 };
  return orders
    .sort((a, b) => prio[a.priority] - prio[b.priority] || b.ageDays - a.ageDays)
    .map((o, i) => ({ ...o, id: `WO-${plant.id.toUpperCase()}-${(4810 + i * 7 + Math.floor(rand() * 5)).toString()}` }));
}

export const HANDOVER: { [plant: string]: { shift: string; author: string; text: string }[] } = {
  krk: [
    { shift: '2nd → 3rd', author: 'Shift lead K. (fictional)', text: 'Machining 1 & 2 starved again from 17:30 — 38 castings received, enough for ~1 shift. Supplier expedite confirmed for Thursday. Pulled 2 operators to Exciter Final Assembly.' },
    { shift: '1st → 2nd', author: 'Shift lead P. (fictional)', text: 'Board Test fixture dropping contacts intermittently. Vendor tech arrives 09:00 tomorrow; reroute urgent boards through the backup fixture.' },
    { shift: '3rd → 1st', author: 'Shift lead M. (fictional)', text: 'Coil winding ran clean, 2% over target. No safety events. Housekeeping audit passed.' },
  ],
  grf: [
    { shift: '2nd → 3rd', author: 'Shift lead T. (fictional)', text: 'Honing still on quality hold — 100% bore inspection continues. MRB scheduled 10:00. Keep suspect lot 26-1147 quarantined.' },
    { shift: '1st → 2nd', author: 'Shift lead J. (fictional)', text: 'Crimp cell back up after guard interlock repair. Safety stand-down completed with all shifts.' },
    { shift: '3rd → 1st', author: 'Shift lead A. (fictional)', text: 'FMU hydraulic test caught up on Tuesday backlog. 4 units waiting on paperwork sign-off.' },
  ],
  lkm: [
    { shift: '2nd → 3rd', author: 'Shift lead B. (fictional)', text: 'Piston machining doing first-article runs for the new rev. Expect lower output until FAI sign-off.' },
    { shift: '1st → 2nd', author: 'Shift lead S. (fictional)', text: 'Test stand 3 holding rate since the bearing swap. Vibration readings normal.' },
    { shift: '3rd → 1st', author: 'Shift lead L. (fictional)', text: 'Valve machining ran lights-out on cell B for 2 hours; no alarms.' },
  ],
  rdg: [
    { shift: '2nd → 3rd', author: 'Shift lead E. (fictional)', text: 'ATP retest loops on the new firmware sequence — engineering tuning thresholds. Log every retest with serial and step.' },
    { shift: '1st → 2nd', author: 'Shift lead V. (fictional)', text: 'SMT line changeover took 55 min (target 40). Feeder carts were not kitted ahead.' },
    { shift: '3rd → 1st', author: 'Shift lead H. (fictional)', text: 'FMU machining on schedule. Coolant concentration adjusted to 7%.' },
  ],
};
