import type {DayKey, Clock} from './types';

export function pad(n: number): string { return (n < 10 ? '0' : '') + n; }
export function dk(d?: Date): DayKey { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
export function parseDk(k: DayKey): Date { const p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
export function addDays(k: DayKey, n: number): DayKey { const d = parseDk(k); d.setDate(d.getDate() + n); return dk(d); }
/** whole days from a to b (b later = positive); rounding absorbs daylight-saving hours */
export function diffDays(a: DayKey, b: DayKey): number { return Math.round((parseDk(b).getTime() - parseDk(a).getTime()) / 864e5); }
export function atMs(k: DayKey, t: Clock): number { const d = parseDk(k), p = t.split(':'); d.setHours(+p[0], +p[1], 0, 0); return d.getTime(); }
export function mins(t: Clock): number { const p = t.split(':'); return (+p[0]) * 60 + (+p[1]); }
/** minutes since midnight to 'HH:MM', wrapping past midnight */
export function hhmm(x: number): Clock { x = ((x % 1440) + 1440) % 1440; return pad(Math.floor(x / 60)) + ':' + pad(x % 60); }
