import type {DayKey, Clock, Med, Freq, Log, Ramadan, State, Dose, TimesHistory} from './types';
import {parseDk, diffDays, atMs, mins, hhmm} from './dates';

export function isPaused(m: Med, day: DayKey): boolean {
  for (const p of m.off) if (day >= p[0] && (!p[1] || day <= p[1])) return true;
  return false;
}
export function inRange(m: Med, day: DayKey): boolean { return day >= m.start && (!m.end || day <= m.end) && !isPaused(m, day); }
export function isPackDay(f: Freq, i: number): boolean { return f.pk ? f.pk.indexOf(i) >= 0 : i < (f.on || f.len || 28); }
export function packIdx(m: Med, day: DayKey): number { const n = m.freq.len || 28; return ((diffDays(m.freq.anchor || m.start, day) % n) + n) % n; }

/** does this medicine have doses on this day? */
export function occurs(m: Med, day: DayKey): boolean {
  const f = m.freq;
  if (f.type === 'prn' || !inRange(m, day)) return false;
  if (f.type === 'weekdays') return f.days.indexOf(parseDk(day).getDay()) >= 0;
  if (f.type === 'interval') { const e = f.every, d = diffDays(f.anchor || m.start, day); return ((d % e) + e) % e === 0; }
  if (f.type === 'cycle') return isPackDay(f, packIdx(m, day));
  return true;
}

export function normHist(a: unknown): TimesHistory[] {
  if (!Array.isArray(a)) return [];
  return a.filter((x: any) => x && /^\d{4}-\d\d-\d\d$/.test(x.to) && Array.isArray(x.times))
    .map((x: any) => ({to: x.to, times: x.times.filter((t: string) => /^\d\d:\d\d$/.test(t))}))
    .sort((p, q) => (p.to < q.to ? -1 : 1));
}
/** the times the medicine had on that day, before any later change */
export function timesOn(m: Med, day: DayKey): Clock[] {
  for (const h of m.tHist || []) if (day <= h.to) return h.times;
  return m.times;
}
/** history to keep when the times change today: the old times stay for every day up to yesterday */
export function histAfterEdit(old: Med, newTimes: Clock[], yesterday: DayKey): TimesHistory[] {
  const hs = (old.tHist || []).slice();
  const changed = JSON.stringify(old.times) !== JSON.stringify(newTimes);
  if (changed && old.start <= yesterday && old.times.length && !(hs.length && hs[hs.length - 1].to >= yesterday))
    hs.push({to: yesterday, times: old.times.slice()});
  return hs;
}

export function rmdActive(r: Ramadan | undefined, day: DayKey): boolean {
  if (!r || !r.periods) return false;
  for (const p of r.periods) if (day >= p[0] && (!p[1] || day <= p[1])) return true;
  return false;
}
/** n doses spread from iftar to suhoor */
export function rmdTimes(r: Ramadan, n: number): Clock[] {
  if (n <= 1) return [r.iftar];
  if (n === 2) return [r.suhoor, r.iftar];
  if (n === 3) return [r.suhoor, r.iftar, r.night];
  const a = mins(r.iftar); let z = mins(r.suhoor); if (z <= a) z += 1440;
  const out: Clock[] = [];
  for (let i = 0; i < n; i++) { const t = hhmm(Math.round(a + (z - a) * i / (n - 1))); if (out.indexOf(t) < 0) out.push(t); }
  return out;
}
export function effTimes(r: Ramadan | undefined, m: Med, day: DayKey): Clock[] {
  const base = timesOn(m, day);
  if (m.freq.type === 'prn' || m.rmd !== 'move' || !base.length || !r || !rmdActive(r, day)) return base;
  return rmdTimes(r, base.length);
}

/* logged doses by day and medicine, so a dose logged at a time the medicine no longer has never disappears */
let idx: {log: Log | null; d: Record<DayKey, Record<string, Clock[]>>} = {log: null, d: {}};
export function invalidateLog(): void { idx = {log: null, d: {}}; }
export function loggedOn(log: Log, day: DayKey): Record<string, Clock[]> {
  if (idx.log !== log) {
    idx = {log, d: {}};
    for (const k of Object.keys(log)) {
      const p = k.split('|');
      if (p.length !== 3 || !/^\d\d:\d\d$/.test(p[2])) continue;
      const d = idx.d[p[0]] || (idx.d[p[0]] = {});
      (d[p[1]] || (d[p[1]] = [])).push(p[2]);
    }
  }
  return idx.d[day] || {};
}

/** every scheduled dose of the day, plus any dose logged at a time that is no longer scheduled */
export function dosesFor(s: State, day: DayKey, person?: string | null): Dose[] {
  const out: Dose[] = [];
  for (const m of s.meds) {
    if (person !== null && person !== undefined && (m.pid || '') !== person) continue;
    if (m.freq.type === 'prn') continue;
    const occ = occurs(m, day), ts = effTimes(s.ramadan, m, day);
    for (const t of ts) {
      const key = day + '|' + m.id + '|' + t;
      if (occ || s.log[key]) out.push({m, t, key, day, at: atMs(day, t)});
    }
    for (const t of loggedOn(s.log, day)[m.id] || []) {
      if (ts.indexOf(t) >= 0) continue;
      const key = day + '|' + m.id + '|' + t;
      if (s.log[key]) out.push({m, t, key, day, at: atMs(day, t)});
    }
  }
  out.sort((a, b) => a.at - b.at || a.m.name.localeCompare(b.m.name));
  return out;
}
