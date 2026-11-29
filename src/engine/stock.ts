import type {Med, Log, LogEntry} from './types';

/** change the stock, never below zero; returns how much it actually changed */
export function applyStock(m: Med | null, delta: number): number {
  if (!m || m.stock === null) return 0;
  const before = m.stock;
  m.stock = Math.max(0, Math.round((m.stock + delta) * 100) / 100);
  return Math.round((m.stock - before) * 100) / 100;
}
export type Adjust = (m: Med, delta: number) => number;

/** log a dose as taken; it remembers what it took out of the stock (dq) */
export function takeLog(log: Log, m: Med, key: string, at: number, adjust: Adjust = applyStock): void {
  const p = log[key];
  if (p && p.s === 'taken') { const k: LogEntry = {s: 'taken', at}; if (p.dq != null) k.dq = p.dq; log[key] = k; return; }
  log[key] = {s: 'taken', at, dq: 0 - adjust(m, -m.amount)};
}
/** give back what a taken dose took out; older entries without dq give back one dose */
export function untakeLog(log: Log, m: Med | null, key: string, adjust: Adjust = applyStock): void {
  const p = log[key];
  if (p && p.s === 'taken' && m) adjust(m, p.dq != null ? p.dq : m.amount);
}
export interface Snap { key: string; log: LogEntry | null; id: string }
/** undo: reverse what is logged now, then redo what was logged before, as stock movements */
export function restoreOne(log: Log, m: Med | null, s: Snap, adjust: Adjust = applyStock): void {
  untakeLog(log, m, s.key, adjust);
  if (s.log && s.log.s === 'taken' && m) log[s.key] = {s: 'taken', at: s.log.at, dq: 0 - adjust(m, -(s.log.dq != null ? s.log.dq : m.amount))};
  else if (s.log) log[s.key] = s.log;
  else delete log[s.key];
}
