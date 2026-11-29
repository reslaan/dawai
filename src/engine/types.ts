/** Day key: 'YYYY-MM-DD' in the phone's local time. */
export type DayKey = string;
/** Clock time: 'HH:MM', 24 hours. */
export type Clock = string;

export interface Freq {
  type: 'daily' | 'weekdays' | 'interval' | 'cycle' | 'prn';
  days: number[];
  every: number;
  anchor?: DayKey;
  /** cycle (pill packs): pack length, active days, or the exact active day indexes */
  len?: number;
  on?: number;
  pk?: number[];
}

export interface TimesHistory { to: DayKey; times: Clock[] }

export interface Med {
  id: string;
  name: string;
  pid?: string;
  amount: number;
  times: Clock[];
  freq: Freq;
  start: DayKey;
  end: DayKey | null;
  /** pauses: [from, to|null] */
  off: [DayKey, DayKey | null][];
  stock: number | null;
  refillAt: number;
  /** Ramadan: 'move' to suhoor/iftar times once confirmed, 'keep' the usual times; anything else waits for confirmation and keeps the usual times */
  rmd?: 'ask' | 'move' | 'keep';
  /** earlier schedules, each used up to and including its `to` day */
  tHist?: TimesHistory[];
}

export interface LogEntry {
  s: 'taken' | 'skipped' | string;
  at: number;
  /** how much a taken dose took out of the stock; absent on entries older than 2.45 */
  dq?: number;
}
export type Log = Record<string, LogEntry>;

export interface Ramadan { suhoor: Clock; iftar: Clock; night: Clock; periods: [DayKey, DayKey | null][] }

export interface State { meds: Med[]; log: Log; ramadan: Ramadan }

export interface Dose { m: Med; t: Clock; key: string; day: DayKey; at: number }
